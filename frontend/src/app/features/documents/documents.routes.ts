import { Routes } from '@angular/router';

/** Detalle real del documento (HU-03/HU-04); el índice vuelve a las carpetas. */
export const DOCUMENTS_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: '/folders',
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
