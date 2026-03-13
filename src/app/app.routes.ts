import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'setup',
    pathMatch: 'full'
  },
  {
    path: 'setup',
    loadComponent: () => import('./pages/setup/setup').then(m => m.SetupPage)
  },
  {
    path: 'live',
    loadComponent: () => import('./pages/live/live').then(m => m.LivePage)
  },
  {
    path: 'history',
    loadComponent: () => import('./pages/history/history').then(m => m.HistoryPage)
  },
  {
    path: 'settings',
    loadComponent: () => import('./pages/settings/settings').then(m => m.SettingsPage)
  }
];
