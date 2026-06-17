const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');
const multer = require('multer');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const OUTPUT_DIR = path.resolve(__dirname, '..', 'output');
const IMAGES_DIR = path.join(OUTPUT_DIR, 'images');
const DATASET_PATH = path.join(OUTPUT_DIR, 'dataset.json');

app.use('/images', express.static(IMAGES_DIR));

const upload = multer({ storage: multer.memoryStorage() });

app.post('/api/import', async (req, res) => {
  try {
    const sourcePath = req.body.path;
    if (!sourcePath) {
      return res.status(400).json({ error: 'path is required' });
    }

    const sourceDir = path.resolve(sourcePath);
    const dirExists = await fs.pathExists(sourceDir);
    if (!dirExists) {
      return res.status(400).json({ error: 'Directory does not exist' });
    }

    const allowedExtensions = new Set(['.png', '.jpg', '.jpeg']);
    const files = await fs.readdir(sourceDir);
    const imageFiles = files
      .filter(f => allowedExtensions.has(path.extname(f).toLowerCase()))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

    if (imageFiles.length === 0) {
      return res.status(400).json({ error: 'No image files found in directory' });
    }

    await fs.emptyDir(IMAGES_DIR);

    const dataset = [];
    for (let i = 0; i < imageFiles.length; i++) {
      const oldName = imageFiles[i];
      const newName = String(i + 1).padStart(6, '0') + '.png';
      const src = path.join(sourceDir, oldName);
      const dest = path.join(IMAGES_DIR, newName);
      await fs.copy(src, dest);

      dataset.push({
        id: i + 1,
        file_name: newName,
        original_file_name: oldName,
        text: '',
        font: 'manual',
        degradations: 'none',
        status: 'new'
      });
    }

    await fs.writeJson(DATASET_PATH, dataset, { spaces: 2 });

    res.json({
      message: 'Import successful',
      count: imageFiles.length,
      dataset: dataset
    });
  } catch (err) {
    console.error('Import error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/upload', upload.array('files'), async (req, res) => {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const allowedExtensions = new Set(['.png', '.jpg', '.jpeg']);
    const imageFiles = files
      .filter(f => allowedExtensions.has(path.extname(f.originalname).toLowerCase()))
      .sort((a, b) => a.originalname.localeCompare(b.originalname, undefined, { numeric: true, sensitivity: 'base' }));

    if (imageFiles.length === 0) {
      return res.status(400).json({ error: 'No valid image files found' });
    }

    await fs.emptyDir(IMAGES_DIR);

    const dataset = [];
    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const newName = String(i + 1).padStart(6, '0') + '.png';
      const dest = path.join(IMAGES_DIR, newName);
      await fs.writeFile(dest, file.buffer);

      dataset.push({
        id: i + 1,
        file_name: newName,
        original_file_name: file.originalname,
        text: '',
        font: 'manual',
        degradations: 'none',
        status: 'new'
      });
    }

    await fs.writeJson(DATASET_PATH, dataset, { spaces: 2 });

    res.json({
      message: 'Upload successful',
      count: imageFiles.length,
      dataset: dataset
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

async function readDataset() {
  const exists = await fs.pathExists(DATASET_PATH);
  if (!exists) return [];
  return await fs.readJson(DATASET_PATH);
}

async function writeDataset(data) {
  await fs.writeJson(DATASET_PATH, data, { spaces: 2 });
}

app.get('/api/dataset/next', async (req, res) => {
  try {
    const dataset = await readDataset();
    const nextItem = dataset.find(item => item.status === 'new');
    if (!nextItem) {
      return res.status(404).json({ error: 'No new items left' });
    }
    res.json(nextItem);
  } catch (err) {
    console.error('Get next error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/dataset/update', async (req, res) => {
  try {
    const { id, text, font, degradations, status } = req.body;
    if (id === undefined || id === null) {
      return res.status(400).json({ error: 'id is required' });
    }

    const dataset = await readDataset();
    const index = dataset.findIndex(item => item.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `Item with id ${id} not found` });
    }

    if (text !== undefined) dataset[index].text = text;
    if (font !== undefined) dataset[index].font = font;
    if (degradations !== undefined) dataset[index].degradations = degradations;
    if (status !== undefined) dataset[index].status = status;

    await writeDataset(dataset);

    res.json(dataset[index]);
  } catch (err) {
    console.error('Update error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dataset/neighbor', async (req, res) => {
  try {
    const id = parseInt(req.query.id, 10);
    const direction = req.query.direction;
    if (!id || !direction || !['prev', 'next'].includes(direction)) {
      return res.status(400).json({ error: 'id and direction (prev|next) are required' });
    }

    const dataset = await readDataset();
    const index = dataset.findIndex(item => item.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `Item with id ${id} not found` });
    }

    const neighborIndex = direction === 'next' ? index + 1 : index - 1;
    if (neighborIndex < 0 || neighborIndex >= dataset.length) {
      return res.status(404).json({ error: 'No neighbor in that direction' });
    }

    res.json(dataset[neighborIndex]);
  } catch (err) {
    console.error('Get neighbor error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dataset', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(10000, parseInt(req.query.limit, 10) || 50));
    const dataset = await readDataset();
    const total = dataset.length;
    const start = (page - 1) * limit;
    const items = dataset.slice(start, start + limit);

    res.json({ items, total, page, limit });
  } catch (err) {
    console.error('Get dataset error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/paths', (req, res) => {
  res.json({
    outputDir: path.resolve(OUTPUT_DIR),
    imagesDir: path.resolve(IMAGES_DIR),
    datasetPath: path.resolve(DATASET_PATH),
  });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
