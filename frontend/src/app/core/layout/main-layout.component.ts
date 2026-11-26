import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Role } from '../models/role.model';
import { AuthService } from '../services/auth.service';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  roles: readonly Role[];
}

/** Menú visible según el rol. La etiqueta "Revisión y Aprobación" es solo de negocio. */
const MENU_ITEMS: readonly MenuItem[] = [
  {
    label: 'Carpetas',
    icon: 'folder',
    route: '/folders',
    roles: ['ROLE_ADMIN', 'ROLE_UPLOADER'],
  },
  {
    label: 'Documentos',
    icon: 'description',
    route: '/documents',
    roles: ['ROLE_ADMIN', 'ROLE_UPLOADER'],
  },
  {
    label: 'Revisión y Aprobación',
    icon: 'fact_check',
    route: '/approvals',
    roles: ['ROLE_ADMIN', 'ROLE_APPROVER'],
  },
  {
    label: 'Auditoría',
    icon: 'history',
    route: '/audit',
    roles: ['ROLE_ADMIN', 'ROLE_APPROVER'],
  },
  {
    label: 'Usuarios',
    icon: 'people',
    route: '/admin/users',
    roles: ['ROLE_ADMIN'],
  },
];

@Component({
  selector: 'app-main-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  private readonly authService = inject(AuthService);

  readonly currentUser = this.authService.currentUser;
  readonly menuItems = computed(() =>
    MENU_ITEMS.filter((item) => this.authService.hasAnyRole(item.roles)),
  );

  logout(): void {
    this.authService.logout();
  }
}
