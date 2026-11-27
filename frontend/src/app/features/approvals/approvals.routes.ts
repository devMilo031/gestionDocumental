import { Routes } from '@angular/router';

/** Bandeja del revisor asignado (HU-04); `/approvals` ya tiene roleGuard en app.routes.ts. */
export const APPROVALS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./review-queue.component').then((m) => m.ReviewQueueComponent),
    data: { title: 'Revisión y Aprobación' },
  },
];
