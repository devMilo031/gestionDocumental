import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { MainLayoutComponent } from './core/layout/main-layout.component';

/**
 * Rutas base de la Fase 0.
 * /login y /forbidden son públicas; el resto vive bajo el layout protegido.
 * Cada feature se carga lazy y contiene un placeholder hasta su fase real:
 *   - admin     → Fase 1 (HU-07)
 *   - folders   → Fase 2 (HU-06)
 *   - documents → Fases 2-3 (HU-03)
 *   - approvals → Fase 3 (HU-04)
 *   - audit     → Fase 4 (HU-05)
 */
export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () =>
      import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'forbidden',
    loadComponent: () =>
      import('./shared/forbidden/forbidden.component').then(
        (m) => m.ForbiddenComponent,
      ),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./shared/placeholder/placeholder.component').then(
            (m) => m.PlaceholderComponent,
          ),
        data: { title: 'Inicio' },
      },
      {
        path: 'admin',
        canActivate: [roleGuard(['ROLE_ADMIN'])],
        loadChildren: () =>
          import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
      {
        path: 'folders',
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_UPLOADER'])],
        loadChildren: () =>
          import('./features/folders/folders.routes').then(
            (m) => m.FOLDERS_ROUTES,
          ),
      },
      {
        path: 'documents',
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_UPLOADER'])],
        loadChildren: () =>
          import('./features/documents/documents.routes').then(
            (m) => m.DOCUMENTS_ROUTES,
          ),
      },
      {
        path: 'approvals',
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_APPROVER'])],
        loadChildren: () =>
          import('./features/approvals/approvals.routes').then(
            (m) => m.APPROVALS_ROUTES,
          ),
      },
      {
        path: 'audit',
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_APPROVER'])],
        loadChildren: () =>
          import('./features/audit/audit.routes').then((m) => m.AUDIT_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
