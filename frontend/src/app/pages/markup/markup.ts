import { Component, inject, OnInit, signal, viewChild, ElementRef, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { DatasetService, DatasetItem } from '../../services/dataset.service';

const API = 'http://localhost:3000';

@Component({
  selector: 'app-markup',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="markup">
      <input #folderInput type="file" webkitdirectory (change)="onNativeFolderSelected($event)" hidden />

      <div class="toolbar">
        <div class="toolbar-row">
          <span class="toolbar-label">Исходная папка:</span>
          <button type="button" class="btn btn-sm btn-secondary" (click)="browseSource()">
            Выбрать папку с изображениями
          </button>
          @if (pendingFiles().length > 0) {
            <span class="badge">{{ pendingFiles().length }} изображ.</span>
          }
          <button type="button" class="btn btn-sm btn-primary" (click)="importFiles()"
            [disabled]="importing() || pendingFiles().length === 0">
            {{ importing() ? 'Импорт...' : 'Импортировать' }}
          </button>
        </div>
        <div class="toolbar-row">
          <span class="toolbar-label">Сохранить в:</span>
          <button type="button" class="btn btn-sm btn-secondary" (click)="browseOutput()">
            Сохранить куда
          </button>
          @if (outputDirName()) {
            <span class="badge">{{ outputDirName() }}</span>
          }
          <button type="button" class="btn btn-sm btn-primary" (click)="exportDataset()"
            [disabled]="exporting() || !outputHandle()">
            {{ exporting() ? 'Экспорт...' : 'Экспортировать' }}
          </button>
        </div>
        @if (statusMessage()) {
          <div class="status-msg" [class.error]="statusError()">{{ statusMessage() }}</div>
        }
      </div>

      @if (loading()) {
        <div class="loading">Загрузка...</div>
      } @else if (error()) {
        <div class="error">{{ error() }}</div>
      } @else if (item(); as current) {
        <div class="image-wrapper">
          <img
            [src]="'http://localhost:3000/images/' + current.file_name"
            [alt]="'Image ' + current.id"
          />
        </div>

        <form class="form" #formEl (ngSubmit)="save()">
          <div class="field">
            <label for="text">Текст</label>
            <textarea
              #textInput
              id="text"
              [(ngModel)]="form.text"
              name="text"
              placeholder="Введите текст... (Enter — сохранить)"
              rows="3"
            ></textarea>
          </div>

          <div class="field-row">
            <div class="field">
              <label for="font">Шрифт</label>
              <select id="font" [(ngModel)]="form.font" name="font">
                <option value="manual">Рукописный</option>
                <option value="printed">Печатный</option>
                <option value="mixed">Смешанный</option>
              </select>
            </div>

            <div class="field">
              <label for="degradations">Деградация</label>
              <select id="degradations" [(ngModel)]="form.degradations" name="degradations">
                <option value="none">Нет</option>
                <option value="noise">Шум</option>
                <option value="blur">Размытие</option>
                <option value="fade">Выцветание</option>
              </select>
            </div>
          </div>

          <div class="actions">
            <button type="submit" class="btn btn-primary" [disabled]="saving()">
              {{ saving() ? 'Сохранение...' : 'Сохранить и далее' }}
            </button>
            <button type="button" class="btn btn-secondary" (click)="skip()" [disabled]="saving()">
              Пропустить
            </button>
            <button type="button" class="btn btn-danger" (click)="reject()" [disabled]="saving()">
              Брак
            </button>
          </div>
        </form>
      }

      @if (statsTotal() > 0) {
        <div class="footer">
          <div class="footer-row">
            <span>Осталось: <strong>{{ statsRemaining() }}</strong></span>
            <span class="sep">|</span>
            <span>Размечено: <strong>{{ statsMarked() }}</strong></span>
            <span class="sep">|</span>
            <span>Всего: <strong>{{ statsTotal() }}</strong></span>
          </div>
          <div class="footer-row paths">
            @if (sourceDirName()) {
              <span class="footer-path">Исходная: {{ sourceDirName() }}</span>
            }
            @if (tempDirPath()) {
              <span class="footer-path">Временная: {{ tempDirPath() }}</span>
            }
            @if (outputDirName()) {
              <span class="footer-path">Сохранение: {{ outputDirName() }}</span>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
    .markup {
      display: flex;
      flex-direction: column;
      height: 100%;
      gap: 12px;
    }

    .toolbar {
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .toolbar-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .toolbar-label {
      font-size: 12px;
      font-weight: 500;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      white-space: nowrap;
    }

    .badge {
      font-size: 13px;
      font-weight: 500;
      color: var(--text-secondary);
    }

    .btn-sm {
      padding: 6px 14px;
      font-size: 13px;
    }

    .status-msg {
      font-size: 13px;
      font-weight: 500;
      color: var(--success);
    }

    .status-msg.error {
      color: #dc2626;
    }

    .loading, .error {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      font-size: 16px;
      color: var(--text-secondary);
    }

    .error {
      color: #dc2626;
    }

    .image-wrapper {
      flex: 1;
      min-height: 0;
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .image-wrapper img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }

    .form {
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .field label {
      font-size: 12px;
      font-weight: 500;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .field textarea,
    .field select {
      font-family: inherit;
      font-size: 14px;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg);
      color: var(--text);
      outline: none;
      transition: border-color 0.15s;
    }

    .field textarea:focus,
    .field select:focus {
      border-color: var(--primary);
    }

    .field-row {
      display: flex;
      gap: 12px;
    }

    .field-row .field {
      flex: 1;
    }

    .actions {
      display: flex;
      gap: 8px;
    }

    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: var(--radius-sm);
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s;
    }

    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-primary {
      background: var(--primary);
      color: #fff;
    }

    .btn-primary:hover:not(:disabled) {
      background: var(--primary-hover);
    }

    .btn-secondary {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .btn-secondary:hover:not(:disabled) {
      background: var(--border);
    }

    .btn-danger {
      background: #fee2e2;
      color: #dc2626;
    }

    .btn-danger:hover:not(:disabled) {
      background: #fecaca;
    }

    .footer {
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 10px 16px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .footer-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .footer-row strong {
      color: var(--text);
      font-weight: 600;
    }

    .sep {
      color: var(--border);
    }

    .footer-path {
      font-size: 12px;
      font-family: 'Consolas', 'Courier New', monospace;
      background: var(--bg);
      padding: 2px 8px;
      border-radius: 4px;
      color: var(--text-secondary);
    }

    .paths {
      gap: 8px;
    }
    `,
  ],
})
export class MarkupPage implements OnInit {
  private dataset = inject(DatasetService);

  folderInput = viewChild<ElementRef<HTMLInputElement>>('folderInput');
  textInput = viewChild<ElementRef<HTMLTextAreaElement>>('textInput');

  item = signal<DatasetItem | null>(null);
  loading = signal(true);
  saving = signal(false);
  error = signal('');

  form = { text: '', font: 'manual', degradations: 'none' };

  private navGuard = false;

  pendingFiles = signal<File[]>([]);
  importing = signal(false);
  outputHandle = signal<FileSystemDirectoryHandle | null>(null);
  outputDirName = signal('');
  exporting = signal(false);
  statusMessage = signal('');
  statusError = signal(false);

  statsTotal = signal(0);
  statsMarked = signal(0);
  statsRemaining = signal(0);
  sourceDirName = signal('');
  tempDirPath = signal('');

  ngOnInit() {
    this.fetchNext();
    this.refreshStats();
    this.refreshPaths();
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(e: KeyboardEvent) {
    if (!this.item()) return;

    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this.save();
      return;
    }

    if (e.key === 'ArrowLeft' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this.navigate('prev');
      return;
    }

    if (e.key === 'ArrowRight' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this.navigate('next');
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Delete') {
      e.preventDefault();
      this.reject();
      return;
    }
  }

  async browseSource() {
    if ('showDirectoryPicker' in window) {
      try {
        const handle: FileSystemDirectoryHandle = await (window as any).showDirectoryPicker();
        const files: File[] = [];
        const allowed = new Set(['.png', '.jpg', '.jpeg']);
        for await (const entry of (handle as any).values()) {
          if (entry.kind === 'file') {
            const file: File = await entry.getFile();
            const ext = '.' + file.name.split('.').pop()!.toLowerCase();
            if (allowed.has(ext)) files.push(file);
          }
        }
        files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
        this.pendingFiles.set(files);
        this.sourceDirName.set(handle.name);
        this.clearStatus();
      } catch {
        /* user cancelled */
      }
    } else {
      this.folderInput()?.nativeElement.click();
    }
  }

  onNativeFolderSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const fileList = input.files;
    if (!fileList) return;
    const allowed = new Set(['.png', '.jpg', '.jpeg']);
    const files: File[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const ext = '.' + file.name.split('.').pop()!.toLowerCase();
      if (allowed.has(ext)) files.push(file);
    }
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    this.pendingFiles.set(files);
    if (files.length > 0) {
      this.sourceDirName.set(files[0].webkitRelativePath.split('/')[0]);
    }
    this.clearStatus();
    input.value = '';
  }

  async importFiles() {
    const files = this.pendingFiles();
    if (files.length === 0) return;
    this.importing.set(true);
    this.clearStatus();
    try {
      const result = await lastValueFrom(this.dataset.uploadFiles(files));
      this.statusMessage.set(`Импортировано ${result.count} изображений`);
      this.pendingFiles.set([]);
      this.fetchNext();
      this.refreshStats();
    } catch (err: any) {
      this.statusMessage.set(err.error?.error || 'Ошибка импорта');
      this.statusError.set(true);
    } finally {
      this.importing.set(false);
    }
  }

  async browseOutput() {
    if (!('showDirectoryPicker' in window)) {
      this.statusMessage.set('Функция доступна только в Chrome/Edge');
      this.statusError.set(true);
      return;
    }
    try {
      const handle: FileSystemDirectoryHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      this.outputHandle.set(handle);
      this.outputDirName.set(handle.name);
      this.clearStatus();
    } catch {
      /* user cancelled */
    }
  }

  async exportDataset() {
    const handle = this.outputHandle();
    if (!handle) return;
    this.exporting.set(true);
    this.clearStatus();
    try {
      const page = await lastValueFrom(this.dataset.getPage(1, 10000));
      const allItems = page.items;
      const unmarkedCount = allItems.filter(i => i.status === 'new').length;
      const markedItems = allItems.filter(i => i.status !== 'new');

      if (unmarkedCount > 0) {
        const proceed = confirm(
          `Обнаружено ${unmarkedCount} неразмеченных изображений. ` +
          `Они не будут включены в экспорт. Продолжить?`
        );
        if (!proceed) {
          this.exporting.set(false);
          return;
        }
      }

      if (markedItems.length === 0) {
        this.statusMessage.set('Нет размеченных данных для экспорта');
        this.statusError.set(true);
        this.exporting.set(false);
        return;
      }

      const datasetJson = JSON.stringify(markedItems, null, 2);
      const datasetHandle = await handle.getFileHandle('dataset.json', { create: true });
      const dWritable = await datasetHandle.createWritable();
      await dWritable.write(datasetJson);
      await dWritable.close();

      for (const item of markedItems) {
        const resp = await fetch(`${API}/images/${item.file_name}`);
        const blob = await resp.blob();
        const imgHandle = await handle.getFileHandle(item.file_name, { create: true });
        const iWritable = await imgHandle.createWritable();
        await iWritable.write(blob);
        await iWritable.close();
      }

      this.statusMessage.set(
        `Экспортировано: ${markedItems.length} изображений + dataset.json` +
        (unmarkedCount > 0 ? ` (${unmarkedCount} неразмеченных пропущено)` : '')
      );
    } catch (err) {
      this.statusMessage.set('Ошибка экспорта');
      this.statusError.set(true);
    } finally {
      this.exporting.set(false);
    }
  }

  private async refreshStats() {
    try {
      const page = await lastValueFrom(this.dataset.getPage(1, 10000));
      const items = page.items;
      this.statsTotal.set(items.length);
      this.statsMarked.set(items.filter(i => i.status !== 'new').length);
      this.statsRemaining.set(items.filter(i => i.status === 'new').length);
    } catch {
      /* dataset may not exist yet */
    }
  }

  private async refreshPaths() {
    try {
      const paths = await lastValueFrom(this.dataset.getPaths());
      this.tempDirPath.set(paths.outputDir);
    } catch {
      /* ignore */
    }
  }

  private clearStatus() {
    this.statusMessage.set('');
    this.statusError.set(false);
  }

  fetchNext() {
    this.loading.set(true);
    this.error.set('');
    this.dataset.getNext().subscribe({
      next: (item) => {
        this.item.set(item);
        this.form.text = item.text || '';
        this.form.font = item.font || 'manual';
        this.form.degradations = item.degradations || 'none';
        this.loading.set(false);
        setTimeout(() => this.textInput()?.nativeElement.focus(), 50);
      },
      error: (err) => {
        this.item.set(null);
        this.error.set(err.status === 404 ? 'Все изображения размечены' : 'Ошибка загрузки');
        this.loading.set(false);
      },
    });
  }

  private loadItem(item: DatasetItem) {
    this.item.set(item);
    this.form.text = item.text || '';
    this.form.font = item.font || 'manual';
    this.form.degradations = item.degradations || 'none';
    this.loading.set(false);
    setTimeout(() => this.textInput()?.nativeElement.focus(), 50);
  }

  navigate(dir: 'prev' | 'next') {
    const current = this.item();
    if (!current || this.navGuard) return;
    this.navGuard = true;
    this.loading.set(true);
    this.error.set('');
    this.dataset.getNeighbor(current.id, dir).subscribe({
      next: (item) => {
        this.navGuard = false;
        this.loadItem(item);
      },
      error: (err) => {
        this.navGuard = false;
        this.loading.set(false);
        if (err.status !== 404) {
          this.error.set('Ошибка навигации');
        } else {
          this.loading.set(false);
        }
      },
    });
  }

  save() {
    const current = this.item();
    if (!current || this.saving()) return;
    this.saving.set(true);
    this.dataset.update(current.id, {
      text: this.form.text,
      font: this.form.font,
      degradations: this.form.degradations,
      status: 'accepted',
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.fetchNext();
        this.refreshStats();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  skip() {
    this.fetchNext();
  }

  reject() {
    const current = this.item();
    if (!current || this.saving()) return;
    this.saving.set(true);
    this.dataset.update(current.id, { status: 'rejected' }).subscribe({
      next: () => {
        this.saving.set(false);
        this.fetchNext();
        this.refreshStats();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }
}
