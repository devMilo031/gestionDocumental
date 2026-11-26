import { Routes } from '@angular/router';

/** Fase 2: árbol de carpetas, breadcrumbs y carga de documentos (HU-06). */
export const FOLDERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../../shared/placeholder/placeholder.component').then(
        (m) => m.PlaceholderComponent,
      ),
    data: { title: 'Carpetas' },
  },
];
