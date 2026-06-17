import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatasetService, DatasetItem, DatasetPage } from '../../services/dataset.service';

@Component({
  selector: 'app-archive',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="archive">
      @if (loading() && items().length === 0) {
        <div class="loading">Загрузка...</div>
      } @else {
        <div class="sidebar">
          <div class="grid">
            @for (item of items(); track item.id) {
              <div
                class="thumb"
                [class.selected]="selectedItem()?.id === item.id"
                [class.accepted]="item.status === 'accepted'"
                [class.rejected]="item.status === 'rejected'"
                [class.new]="item.status === 'new'"
                (click)="selectItem(item)"
              >
                <img
                  [src]="'http://localhost:3000/images/' + item.file_name"
                  [alt]="'Item ' + item.id"
                  loading="lazy"
                />
                <div class="thumb-footer">
                  <span class="thumb-id">#{{ item.id }}</span>
                  <span class="thumb-status" [class.accepted]="item.status === 'accepted'" [class.rejected]="item.status === 'rejected'">
                    {{ item.status === 'new' ? 'новый' : item.status === 'accepted' ? '✓' : '✗' }}
                  </span>
                </div>
              </div>
            }
          </div>

          <div class="pagination">
            <button class="btn btn-secondary btn-sm" (click)="prevPage()" [disabled]="page() <= 1 || loading()">
              ← Назад
            </button>
            <span class="page-info">{{ page() }} / {{ totalPages }}</span>
            <button class="btn btn-secondary btn-sm" (click)="nextPage()" [disabled]="page() >= totalPages || loading()">
              Вперед →
            </button>
          </div>
        </div>

        <div class="detail">
          @if (selectedItem(); as item) {
            <div class="detail-image">
              <img
                [src]="'http://localhost:3000/images/' + item.file_name"
                [alt]="'Image ' + item.id"
              />
            </div>

            <form class="detail-form" (ngSubmit)="saveChanges()">
              <div class="detail-header">
                <h3>#{{ item.id }}</h3>
                <span class="status-badge" [class.accepted]="item.status === 'accepted'" [class.rejected]="item.status === 'rejected'">
                  {{ item.status === 'new' ? 'Новый' : item.status === 'accepted' ? 'Принято' : 'Брак' }}
                </span>
              </div>

              <div class="field">
                <label for="archive-text">Текст</label>
                <textarea
                  id="archive-text"
                  [(ngModel)]="form.text"
                  name="text"
                  placeholder="Текст изображения..."
                  rows="4"
                ></textarea>
              </div>

              <div class="field-row">
                <div class="field">
                  <label for="archive-font">Шрифт</label>
                  <select id="archive-font" [(ngModel)]="form.font" name="font">
                    <option value="manual">Рукописный</option>
                    <option value="printed">Печатный</option>
                    <option value="mixed">Смешанный</option>
                  </select>
                </div>

                <div class="field">
                  <label for="archive-degradations">Деградация</label>
                  <select id="archive-degradations" [(ngModel)]="form.degradations" name="degradations">
                    <option value="none">Нет</option>
                    <option value="noise">Шум</option>
                    <option value="blur">Размытие</option>
                    <option value="fade">Выцветание</option>
                  </select>
                </div>
              </div>

              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Сохранение...' : 'Сохранить изменения' }}
              </button>

              @if (saveSuccess()) {
                <div class="success-msg">Изменения сохранены</div>
              }
            </form>
          } @else {
            <div class="detail-empty">
              <p>Выберите элемент из списка</p>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
    .archive {
      display: flex;
      gap: 16px;
      height: 100%;
    }

    .loading {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      width: 100%;
      font-size: 16px;
      color: var(--text-secondary);
    }

    .sidebar {
      width: 320px;
      min-width: 320px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow: hidden;
    }

    .grid {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      align-content: start;
    }

    .thumb {
      background: var(--surface);
      border-radius: var(--radius-sm);
      box-shadow: var(--shadow);
      overflow: hidden;
      cursor: pointer;
      border: 2px solid transparent;
      transition: border-color 0.15s;
    }

    .thumb:hover {
      border-color: var(--primary);
    }

    .thumb.selected {
      border-color: var(--primary);
    }

    .thumb.accepted {
      border-color: var(--success);
    }

    .thumb.accepted:hover {
      border-color: #047857;
    }

    .thumb.rejected {
      border-color: #dc2626;
    }

    .thumb.rejected:hover {
      border-color: #b91c1c;
    }

    .thumb.new {
      border-color: #eab308;
    }

    .thumb.new:hover {
      border-color: #ca8a04;
    }

    .thumb img {
      width: 100%;
      height: 100px;
      object-fit: cover;
      display: block;
    }

    .thumb-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 8px;
      font-size: 11px;
    }

    .thumb-id {
      color: var(--text-secondary);
      font-weight: 500;
    }

    .thumb-status {
      font-weight: 600;
    }

    .thumb-status.accepted {
      color: var(--success);
    }

    .thumb-status.rejected {
      color: #dc2626;
    }

    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 8px 0;
    }

    .page-info {
      font-size: 13px;
      color: var(--text-secondary);
      min-width: 60px;
      text-align: center;
    }

    .btn-sm {
      padding: 6px 12px;
      font-size: 13px;
    }

    .detail {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 16px;
      overflow-y: auto;
    }

    .detail-image {
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 200px;
      max-height: 400px;
    }

    .detail-image img {
      max-width: 100%;
      max-height: 400px;
      object-fit: contain;
    }

    .detail-form {
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .detail-header {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .detail-header h3 {
      font-size: 16px;
      font-weight: 600;
    }

    .status-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 99px;
      background: var(--bg);
      color: var(--text-secondary);
    }

    .status-badge.accepted {
      background: #d1fae5;
      color: #065f46;
    }

    .status-badge.rejected {
      background: #fee2e2;
      color: #dc2626;
    }

    .detail-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--text-secondary);
      font-size: 15px;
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

    .success-msg {
      font-size: 13px;
      color: var(--success);
      font-weight: 500;
    }
    `,
  ],
})
export class ArchivePage implements OnInit {
  private dataset = inject(DatasetService);

  items = signal<DatasetItem[]>([]);
  total = signal(0);
  page = signal(1);
  limit = 50;
  loading = signal(false);
  saving = signal(false);
  saveSuccess = signal(false);
  selectedItem = signal<DatasetItem | null>(null);

  form = { text: '', font: 'manual', degradations: 'none' };

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total() / this.limit));
  }

  ngOnInit() {
    this.loadPage(1);
  }

  loadPage(page: number) {
    this.loading.set(true);
    this.selectedItem.set(null);
    this.page.set(page);
    this.dataset.getPage(page, this.limit).subscribe({
      next: (res: DatasetPage) => {
        const sorted = [...res.items].sort((a, b) => {
          const order: Record<string, number> = { accepted: 0, rejected: 1, new: 2 };
          return (order[a.status] ?? 2) - (order[b.status] ?? 2);
        });
        this.items.set(sorted);
        this.total.set(res.total);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  nextPage() {
    if (this.page() < this.totalPages) {
      this.loadPage(this.page() + 1);
    }
  }

  prevPage() {
    if (this.page() > 1) {
      this.loadPage(this.page() - 1);
    }
  }

  selectItem(item: DatasetItem) {
    this.selectedItem.set(item);
    this.form.text = item.text || '';
    this.form.font = item.font || 'manual';
    this.form.degradations = item.degradations || 'none';
    this.saveSuccess.set(false);
  }

  saveChanges() {
    const item = this.selectedItem();
    if (!item || this.saving()) return;
    this.saving.set(true);
    this.saveSuccess.set(false);
    this.dataset.update(item.id, {
      text: this.form.text,
      font: this.form.font,
      degradations: this.form.degradations,
    }).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        this.selectedItem.set(updated);
        this.items.update(list =>
          list.map(i => i.id === updated.id ? updated : i)
        );
        setTimeout(() => this.saveSuccess.set(false), 2000);
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }
}
