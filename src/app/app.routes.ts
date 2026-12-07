import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Meridian — Product analytics',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: '**',
    title: 'Not found — Meridian',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
