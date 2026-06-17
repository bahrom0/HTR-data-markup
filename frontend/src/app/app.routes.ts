import { Routes } from '@angular/router';
import { MarkupPage } from './pages/markup/markup';
import { ArchivePage } from './pages/archive/archive';
import { ViewerPage } from './pages/viewer/viewer';

export const routes: Routes = [
  { path: '', redirectTo: '/markup', pathMatch: 'full' },
  { path: 'markup', component: MarkupPage },
  { path: 'archive', component: ArchivePage },
  { path: 'viewer', component: ViewerPage },
];
