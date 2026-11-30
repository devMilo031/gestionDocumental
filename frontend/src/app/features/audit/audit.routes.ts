import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

/**
 * HU-05: `/audit` es la auditoría global (solo ADMIN) y `/audit/:id` la trazabilidad
 * de un documento, accesible también para documentos eliminados.
 */
export const AUDIT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [roleGuard(['ROLE_ADMIN'])],
    loadComponent: () =>
      import('./global-audit.component').then((m) => m.GlobalAuditComponent),
    data: { title: 'Auditoría global' },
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
