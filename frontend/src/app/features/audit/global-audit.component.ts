import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  MatPaginatorIntl,
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ROLE_LABELS, Role } from '../../core/models/role.model';
import { problemMessage } from '../../core/utils/problem-message';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
import { PaginatorIntlEs } from '../../shared/components/paginator-intl-es';
import { AuditEntryResponse } from '../documents/document.model';
import {
  AUDIT_ACTION_TYPES,
  AuditFilters,
  auditActionIcon,
  auditActionLabel,
  auditDetail,
  auditInstant,
} from './audit.model';
import { AuditService } from './audit.service';

/** Auditoría global paginada con filtros, reservada a ADMIN (HU-02/HU-05). */
@Component({
  selector: 'app-global-audit',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    EmptyStateComponent,
    ErrorAlertComponent,
  ],
  templateUrl: './global-audit.component.html',
  styleUrl: './global-audit.component.scss',
  providers: [{ provide: MatPaginatorIntl, useClass: PaginatorIntlEs }],
})
export class GlobalAuditComponent implements OnInit {
  private readonly auditService = inject(AuditService);

  readonly displayedColumns = [
    'occurredAt',
    'user',
    'action',
    'document',
    'version',
    'detail',
  ];
  readonly actionTypes = AUDIT_ACTION_TYPES;

  readonly filters = new FormGroup({
    userId: new FormControl<number | null>(null),
    actionType: new FormControl('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });

  readonly entries = signal<AuditEntryResponse[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly size = signal(20);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly rangeError = signal<string | null>(null);

  /** Filtros vigentes: se conservan al cambiar de página o de tamaño. */
  private readonly activeFilters = signal<AuditFilters>({});

  readonly hasFilters = computed(() =>
    Object.values(this.activeFilters()).some((value) => !!value),
  );

  readonly pageLabel = computed(
    () => `Página ${this.page() + 1} de ${Math.max(1, Math.ceil(this.total() / this.size()))}`,
  );

  ngOnInit(): void {
    this.load();
  }

  applyFilters(): void {
    const { userId, actionType, from, to } = this.filters.getRawValue();
    if (userId !== null && (!Number.isInteger(userId) || userId <= 0)) {
      this.rangeError.set('El ID de usuario debe ser un número positivo.');
      return;
    }

    const fromInstant = auditInstant(from);
    const toInstant = auditInstant(to);
    if (fromInstant && toInstant && fromInstant > toInstant) {
      this.rangeError.set('La fecha desde no puede ser posterior a la fecha hasta.');
      return;
    }

    this.rangeError.set(null);
    this.page.set(0);
    const filters: AuditFilters = {
      userId,
      actionType: actionType || null,
      from: fromInstant,
      to: toInstant,
    };
    this.activeFilters.set(filters);
    this.load(filters);
  }

  clearFilters(): void {
    this.filters.reset({ userId: null, actionType: '', from: '', to: '' });
    this.rangeError.set(null);
    this.page.set(0);
    this.activeFilters.set({});
    this.load();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.load(this.activeFilters());
  }

  actionLabel(actionType: string): string {
    return auditActionLabel(actionType);
  }

  actionIcon(actionType: string): string {
    return auditActionIcon(actionType);
  }

  roleLabel(role: string): string {
    return ROLE_LABELS[role as Role] ?? role;
  }

  detail(entry: AuditEntryResponse): string | null {
    return auditDetail(entry);
  }

  trackById(_index: number, entry: AuditEntryResponse): number {
    return entry.id;
  }

  private load(filters: AuditFilters = {}): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.auditService.global(filters, this.page(), this.size()).subscribe({
      next: (result) => {
        this.entries.set(result.content);
        this.total.set(result.totalElements);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.entries.set([]);
        this.total.set(0);
        this.errorMessage.set(problemMessage(error, 'No fue posible cargar la auditoría.'));
        this.loading.set(false);
      },
    });
  }
}
