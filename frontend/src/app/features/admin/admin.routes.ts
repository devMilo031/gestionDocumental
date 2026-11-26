import { Routes } from '@angular/router';

/** Fase 1: /admin/users con UserListComponent y UserFormDialog. */
export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'users' },
  {
    path: 'users',
    loadComponent: () =>
      import('./user-list.component').then((m) => m.UserListComponent),
    data: { title: 'Usuarios' },
  },
];
