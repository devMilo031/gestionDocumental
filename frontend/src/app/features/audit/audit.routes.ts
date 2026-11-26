import { Routes } from '@angular/router';

/** Fase 4: consulta de la trazabilidad de cada documento (HU-05). */
export const AUDIT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../../shared/placeholder/placeholder.component').then(
        (m) => m.PlaceholderComponent,
      ),
    data: { title: 'Auditoría' },
  },
];
