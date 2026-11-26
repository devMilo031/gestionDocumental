import { Routes } from '@angular/router';

/** Fase 4: consulta de la trazabilidad de cada documento (HU-05). */
export const AUDIT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./audit-timeline.component').then(
        (m) => m.AuditTimelineComponent,
      ),
    data: { title: 'Auditoría' },
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./audit-timeline.component').then(
        (m) => m.AuditTimelineComponent,
      ),
    data: { title: 'Trazabilidad del documento' },
  },
];
