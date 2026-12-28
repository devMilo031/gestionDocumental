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
import {
  MatPaginator,
  MatPaginatorIntl,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import {
  MatSlideToggleChange,
  MatSlideToggleModule,
} from '@angular/material/slide-toggle';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ROLE_LABELS } from '../../core/models/role.model';
import { UserResponse } from '../../core/models/user.model';
import { problemMessage } from '../../core/utils/problem-message';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
import { PaginatorIntlEs } from '../../shared/components/paginator-intl-es';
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
    MatProgressBarModule,
    MatSlideToggleModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
    EmptyStateComponent,
    ErrorAlertComponent,
  ],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss',
  providers: [{ provide: MatPaginatorIntl, useClass: PaginatorIntlEs }],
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
    this.errorMessage.set(null);
    this.userService.setActive(user.id, active).subscribe({
      next: (updated) => this.replace(updated),
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          problemMessage(error, 'No fue posible cambiar el estado del usuario.'),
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
        this.errorMessage.set(
          problemMessage(error, 'No fue posible cargar los usuarios.'),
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
