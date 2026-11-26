import { Routes } from '@angular/router';

/** Lazy-loaded en /login: pantalla real de HU-01 (formulario + errores 401/403). */
export const AUTH_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./login/login.component').then((m) => m.LoginComponent),
  },
];
