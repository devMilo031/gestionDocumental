import { Routes } from '@angular/router';

/** Fase 2: esqueleto del detalle; Fases 3-4: versión, revisión y auditoría. */
export const DOCUMENTS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./document-detail.component').then(
        (m) => m.DocumentDetailComponent,
      ),
    data: { title: 'Documentos' },
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./document-detail.component').then(
        (m) => m.DocumentDetailComponent,
      ),
    data: { title: 'Detalle del documento' },
  },
];
