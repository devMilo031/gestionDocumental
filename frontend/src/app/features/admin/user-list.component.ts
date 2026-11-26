import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import {
  MatSlideToggleChange,
  MatSlideToggleModule,
} from '@angular/material/slide-toggle';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { ROLE_LABELS } from '../../core/models/role.model';
import { UserResponse } from '../../core/models/user.model';
import { UserService } from './user.service';
import {
  UserFormDialog,
  UserFormDialogData,
  UserFormDialogResult,
} from './user-form.dialog';

/** HU-07: listado, alta, edición de rol y activación/desactivación. */
@Component({
  selector: 'app-user-list',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatSlideToggleModule,
    MatSortModule,
    MatTableModule,
  ],
  template: `
    <section class="users-page">
      <header class="users-header">
        <h1>Usuarios</h1>
        <button mat-flat-button color="primary" type="button" (click)="openCreateDialog()">
          <mat-icon>person_add</mat-icon>
          Nuevo usuario
        </button>
      </header>

      @if (errorMessage(); as message) {
        <p class="list-error" role="alert">{{ message }}</p>
      }

      <div class="table-container">
        <table mat-table [dataSource]="dataSource" matSort>
          <ng-container matColumnDef="fullName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Nombre</th>
            <td mat-cell *matCellDef="let user">{{ user.fullName }}</td>
          </ng-container>

          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Correo</th>
            <td mat-cell *matCellDef="let user">{{ user.email }}</td>
          </ng-container>

          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Rol</th>
            <td mat-cell *matCellDef="let user">{{ roleLabel(user.role) }}</td>
          </ng-container>

          <ng-container matColumnDef="active">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Estado</th>
            <td mat-cell *matCellDef="let user">
              {{ user.active ? 'Activo' : 'Inactivo' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="createdAt">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Fecha creación</th>
            <td mat-cell *matCellDef="let user">
              {{ user.createdAt | date: 'dd/MM/yyyy HH:mm' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Acciones</th>
            <td mat-cell *matCellDef="let user" class="actions-cell">
              <button
                mat-icon-button
                type="button"
                aria-label="Editar usuario"
                (click)="openEditDialog(user)"
              >
                <mat-icon>edit</mat-icon>
              </button>
              <mat-slide-toggle
                [checked]="user.active"
                [attr.aria-label]="'Activar o desactivar a ' + user.fullName"
                (change)="toggleActive(user, $event)"
              />
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>

        @if (!loading() && dataSource.data.length === 0) {
          <p class="empty-list">No hay usuarios registrados.</p>
        }

        <mat-paginator
          [pageSizeOptions]="[5, 10, 25]"
          showFirstLastButtons
        ></mat-paginator>
      </div>
    </section>
  `,
  styles: `
    .users-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .table-container {
      overflow-x: auto;
      border-radius: 12px;
      background: var(--mat-sys-surface-container);
    }

    table {
      width: 100%;
    }

    .actions-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .empty-list {
      padding: 1rem;
      text-align: center;
      opacity: 0.7;
    }

    .list-error {
      padding: 0.75rem 1rem;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class UserListComponent implements OnInit, AfterViewInit {
  private readonly userService = inject(UserService);
  private readonly dialog = inject(MatDialog);

  @ViewChild(MatPaginator) private paginator?: MatPaginator;
  @ViewChild(MatSort) private sort?: MatSort;

  readonly displayedColumns: string[] = [
    'fullName',
    'email',
    'role',
    'active',
    'createdAt',
    'actions',
  ];
  readonly dataSource = new MatTableDataSource<UserResponse>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  constructor() {
    this.dataSource.sortingDataAccessor = (user, property) => {
      switch (property) {
        case 'role':
          return ROLE_LABELS[user.role];
        case 'active':
          return user.active ? 1 : 0;
        case 'createdAt':
          return new Date(user.createdAt).getTime();
        default:
          return String(user[property as keyof UserResponse] ?? '');
      }
    };
  }

  roleLabel(role: string): string {
    return ROLE_LABELS[role as keyof typeof ROLE_LABELS];
  }

  ngOnInit(): void {
    this.load();
  }

  ngAfterViewInit(): void {
    if (this.paginator) {
      this.dataSource.paginator = this.paginator;
    }
    if (this.sort) {
      this.dataSource.sort = this.sort;
    }
  }

  openCreateDialog(): void {
    this.openDialog({ mode: 'create' });
  }

  openEditDialog(user: UserResponse): void {
    this.openDialog({ mode: 'edit', user });
  }

  toggleActive(user: UserResponse, event: MatSlideToggleChange): void {
    const active = event.checked;
    this.userService.setActive(user.id, active).subscribe({
      next: (updated) => this.replace(updated),
      error: (error: HttpErrorResponse) => {
        const problem = error.error as ProblemDetail | null;
        this.errorMessage.set(
          problem?.detail ?? 'No fue posible cambiar el estado del usuario.',
        );
        event.source.checked = user.active;
      },
    });
  }

  private openDialog(data: UserFormDialogData): void {
    this.dialog
      .open<UserFormDialog, UserFormDialogData, UserFormDialogResult>(
        UserFormDialog,
        { data, width: '480px' },
      )
      .afterClosed()
      .subscribe((result) => {
        if (result) {
          this.load();
        }
      });
  }

  private load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.userService.list().subscribe({
      next: (users) => {
        this.dataSource.data = users;
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        const problem = error.error as ProblemDetail | null;
        this.errorMessage.set(
          problem?.detail ?? 'No fue posible cargar los usuarios.',
        );
        this.loading.set(false);
      },
    });
  }

  private replace(updated: UserResponse): void {
    this.dataSource.data = this.dataSource.data.map((user) =>
      user.id === updated.id ? updated : user,
    );
  }
}
