import { Component, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatasetService, DatasetItem } from '../../services/dataset.service';

@Component({
  selector: 'app-viewer',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="viewer">
      <div class="toolbar">
        <button type="button" class="btn btn-secondary" (click)="openFolder()">
          Открыть папку с датасетом
        </button>
        @if (dirName()) {
          <span class="badge">{{ dirName() }}</span>
        }
        @if (statusMessage()) {
          <span class="status-msg" [class.error]="statusError()">{{ statusMessage() }}</span>
        }
      </div>

      @if (items().length > 0) {
        <div class="layout">
          <div class="sidebar">
            @for (item of items(); track item.id) {
              <div
                class="file-item"
                [class.selected]="selectedItem()?.id === item.id"
                (click)="selectItem(item)"
              >
                <span class="file-name">{{ item.file_name }}</span>
                <span class="file-status" [class]="item.status">{{ statusLabel(item.status) }}</span>
              </div>
            }
          </div>

          <div class="preview-area">
            @if (selectedItem(); as item) {
              @if (previewUrl()) {
                <div class="image-wrapper">
                  <img [src]="previewUrl()" [alt]="'Image ' + item.file_name" />
                </div>
              } @else {
                <div class="image-wrapper loading-placeholder">Загрузка...</div>
              }

              <div class="meta-panel">
                @if (!editing()) {
                  <div class="meta-grid">
                    <div class="meta-row">
                      <span class="meta-label">ID</span>
                      <span class="meta-value">{{ item.id }}</span>
                    </div>
                    <div class="meta-row">
                      <span class="meta-label">Файл</span>
                      <span class="meta-value">{{ item.file_name }}</span>
                    </div>
                    <div class="meta-row">
                      <span class="meta-label">Оригинал</span>
                      <span class="meta-value">{{ item.original_file_name }}</span>
                    </div>
                    <div class="meta-row">
                      <span class="meta-label">Текст</span>
                      <span class="meta-value">{{ item.text || '—' }}</span>
                    </div>
                    <div class="meta-row">
                      <span class="meta-label">Шрифт</span>
                      <span class="meta-value">{{ fontLabel(item.font) }}</span>
                    </div>
                    <div class="meta-row">
                      <span class="meta-label">Деградация</span>
                      <span class="meta-value">{{ degradLabel(item.degradations) }}</span>
                    </div>
                    <div class="meta-row">
                      <span class="meta-label">Статус</span>
                      <span class="meta-value status-badge" [class]="item.status">{{ statusLabel(item.status) }}</span>
                    </div>
                  </div>
                  <button type="button" class="btn btn-primary" (click)="startEdit()">Изменить</button>
                } @else {
                  <form class="edit-form" (ngSubmit)="saveEdit()">
                    <div class="field">
                      <label for="viewer-text">Текст</label>
                      <textarea id="viewer-text" [(ngModel)]="editForm.text" name="text" rows="3"></textarea>
                    </div>
                    <div class="field-row">
                      <div class="field">
                        <label for="viewer-font">Шрифт</label>
                        <select id="viewer-font" [(ngModel)]="editForm.font" name="font">
                          <option value="manual">Рукописный</option>
                          <option value="printed">Печатный</option>
                          <option value="mixed">Смешанный</option>
                        </select>
                      </div>
                      <div class="field">
                        <label for="viewer-degrad">Деградация</label>
                        <select id="viewer-degrad" [(ngModel)]="editForm.degradations" name="degradations">
                          <option value="none">Нет</option>
                          <option value="noise">Шум</option>
                          <option value="blur">Размытие</option>
                          <option value="fade">Выцветание</option>
                        </select>
                      </div>
                    </div>
                    <div class="actions">
                      <button type="submit" class="btn btn-primary" [disabled]="saving()">
                        {{ saving() ? 'Сохранение...' : 'Сохранить' }}
                      </button>
                      <button type="button" class="btn btn-secondary" (click)="cancelEdit()">Отмена</button>
                    </div>
                  </form>
                }
              </div>
            } @else {
              <div class="empty-state">Выберите файл из списка</div>
            }
          </div>
        </div>
      } @else if (dirName() && items().length === 0) {
        <div class="empty-state">В датасете нет элементов</div>
      }
    </div>
  `,
  styles: [
    `
    .viewer {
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
      align-items: center;
      gap: 10px;
    }

    .badge {
      font-size: 13px;
      font-weight: 500;
      color: var(--text-secondary);
    }

    .status-msg {
      font-size: 13px;
      font-weight: 500;
      color: var(--success);
    }

    .status-msg.error {
      color: #dc2626;
    }

    .layout {
      flex: 1;
      min-height: 0;
      display: flex;
      gap: 12px;
    }

    .sidebar {
      width: 220px;
      min-width: 220px;
      overflow-y: auto;
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .file-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      font-size: 13px;
      transition: background 0.12s;
    }

    .file-item:hover {
      background: var(--bg);
    }

    .file-item.selected {
      background: var(--primary);
      color: #fff;
    }

    .file-item.selected .file-status {
      color: rgba(255,255,255,0.8);
    }

    .file-name {
      font-weight: 500;
    }

    .file-status {
      font-size: 11px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 99px;
      background: var(--bg);
    }

    .file-status.accepted {
      color: var(--success);
      background: #d1fae5;
    }

    .file-status.rejected {
      color: #dc2626;
      background: #fee2e2;
    }

    .file-status.new {
      color: #eab308;
      background: #fef9c3;
    }

    .file-item.selected .file-status {
      background: rgba(255,255,255,0.2);
    }

    .preview-area {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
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

    .loading-placeholder {
      color: var(--text-secondary);
      font-size: 14px;
    }

    .meta-panel {
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .meta-grid {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .meta-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }

    .meta-label {
      font-size: 12px;
      font-weight: 500;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      min-width: 90px;
    }

    .meta-value {
      font-size: 14px;
      color: var(--text);
    }

    .status-badge.accepted {
      color: var(--success);
      font-weight: 600;
    }

    .status-badge.rejected {
      color: #dc2626;
      font-weight: 600;
    }

    .status-badge.new {
      color: #eab308;
      font-weight: 600;
    }

    .edit-form {
      display: flex;
      flex-direction: column;
      gap: 10px;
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

    .empty-state {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--text-secondary);
      font-size: 15px;
    }
    `,
  ],
})
export class ViewerPage {
  private dataset = inject(DatasetService);

  dirHandle: FileSystemDirectoryHandle | null = null;
  dirName = signal('');
  items = signal<DatasetItem[]>([]);
  selectedItem = signal<DatasetItem | null>(null);
  previewUrl = signal('');
  editing = signal(false);
  saving = signal(false);
  statusMessage = signal('');
  statusError = signal(false);

  editForm = { text: '', font: 'manual', degradations: 'none' };

  private currentObjectUrl = '';

  async openFolder() {
    if (!('showDirectoryPicker' in window)) {
      this.statusMessage.set('Функция доступна только в Chrome/Edge');
      this.statusError.set(true);
      return;
    }
    try {
      const handle: FileSystemDirectoryHandle = await (window as any).showDirectoryPicker();
      this.dirHandle = handle;
      this.dirName.set(handle.name);
      this.clearStatus();

      const jsonHandle = await handle.getFileHandle('dataset.json');
      const jsonFile = await jsonHandle.getFile();
      const text = await jsonFile.text();
      const data: DatasetItem[] = JSON.parse(text);
      this.items.set(data);
      if (data.length > 0) {
        this.selectItem(data[0]);
      }
    } catch {
      /* user cancelled */
    }
  }

  async selectItem(item: DatasetItem) {
    this.selectedItem.set(item);
    this.editing.set(false);
    this.clearStatus();
    this.revokePreview();

    try {
      const fileHandle = await this.dirHandle!.getFileHandle(item.file_name);
      const file = await fileHandle.getFile();
      this.currentObjectUrl = URL.createObjectURL(file);
      this.previewUrl.set(this.currentObjectUrl);
    } catch {
      this.statusMessage.set('Файл ' + item.file_name + ' не найден в папке');
      this.statusError.set(true);
      this.previewUrl.set('');
    }
  }

  startEdit() {
    const item = this.selectedItem();
    if (!item) return;
    this.editForm.text = item.text || '';
    this.editForm.font = item.font || 'manual';
    this.editForm.degradations = item.degradations || 'none';
    this.editing.set(true);
  }

  cancelEdit() {
    this.editing.set(false);
  }

  async saveEdit() {
    const item = this.selectedItem();
    if (!item || this.saving()) return;
    this.saving.set(true);
    this.clearStatus();

    const updated: DatasetItem = {
      ...item,
      text: this.editForm.text,
      font: this.editForm.font,
      degradations: this.editForm.degradations,
    };

    this.selectedItem.set(updated);
    this.items.update(list => list.map(i => i.id === updated.id ? updated : i));
    this.editing.set(false);

    try {
      const json = JSON.stringify(this.items(), null, 2);
      const jsonHandle = await this.dirHandle!.getFileHandle('dataset.json', { create: true });
      const writable = await jsonHandle.createWritable();
      await writable.write(json);
      await writable.close();
      this.statusMessage.set('Сохранено');
    } catch {
      this.statusMessage.set('Ошибка сохранения dataset.json');
      this.statusError.set(true);
    } finally {
      this.saving.set(false);
    }
  }

  private revokePreview() {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = '';
    }
  }

  private clearStatus() {
    this.statusMessage.set('');
    this.statusError.set(false);
  }

  statusLabel(s: string): string {
    switch (s) {
      case 'accepted': return 'Принято';
      case 'rejected': return 'Брак';
      default: return 'Новый';
    }
  }

  fontLabel(f: string): string {
    switch (f) {
      case 'printed': return 'Печатный';
      case 'mixed': return 'Смешанный';
      default: return 'Рукописный';
    }
  }

  degradLabel(d: string): string {
    switch (d) {
      case 'noise': return 'Шум';
      case 'blur': return 'Размытие';
      case 'fade': return 'Выцветание';
      default: return 'Нет';
    }
  }
}
