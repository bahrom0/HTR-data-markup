import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app">
      <nav class="tabs">
        <a
          routerLink="/markup"
          routerLinkActive="active"
          class="tab"
        >
          Разметка
        </a>
        <a
          routerLink="/archive"
          routerLinkActive="active"
          class="tab"
        >
          Архив
        </a>
        <a
          routerLink="/viewer"
          routerLinkActive="active"
          class="tab"
        >
          Просмотр датасета
        </a>
      </nav>
      <main class="content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
    .app {
      display: flex;
      flex-direction: column;
      height: 100dvh;
      max-width: 1200px;
      margin: 0 auto;
      padding: 12px 16px;
      gap: 12px;
    }

    .tabs {
      display: flex;
      gap: 4px;
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 4px;
    }

    .tab {
      flex: 1;
      text-align: center;
      padding: 10px 16px;
      border-radius: var(--radius-sm);
      font-size: 14px;
      font-weight: 500;
      color: var(--text-secondary);
      text-decoration: none;
      transition: background 0.15s, color 0.15s;
      cursor: pointer;
    }

    .tab:hover {
      background: var(--bg);
      color: var(--text);
    }

    .tab.active {
      background: var(--primary);
      color: #fff;
    }

    .content {
      flex: 1;
      min-height: 0;
    }
    `,
  ],
})
export class App {}
