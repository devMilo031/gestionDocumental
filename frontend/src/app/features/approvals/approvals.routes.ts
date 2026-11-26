import { Routes } from '@angular/router';

/** Fase 3: bandeja de revisión y dictamen aprobar/devolver (HU-04). */
export const APPROVALS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../../shared/placeholder/placeholder.component').then(
        (m) => m.PlaceholderComponent,
      ),
    data: { title: 'Revisión y Aprobación' },
  },
];
