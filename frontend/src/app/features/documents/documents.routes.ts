import { Routes } from '@angular/router';

/** Fases 2-3: detalle de documentos, versiones y envío a revisión (HU-03). */
export const DOCUMENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../../shared/placeholder/placeholder.component').then(
        (m) => m.PlaceholderComponent,
      ),
    data: { title: 'Documentos' },
  },
];
