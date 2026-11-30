import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { PageEvent, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { ROLE_LABELS, Role } from '../../core/models/role.model';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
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
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    ErrorAlertComponent,
  ],
  template: `
    <section class="audit-page">
      <header class="audit-header">
        <div>
          <h1>Auditoría global</h1>
          <p class="subtitle">
            Bitácora inalterable de todas las acciones sobre documentos
          </p>
        </div>
        <span class="total">Total: {{ total() }} registros · {{ pageLabel() }}</span>
      </header>

      <app-error-alert [message]="errorMessage() ?? rangeError()" />

      <mat-card appearance="outlined" class="filters-card">
        <mat-card-content>
          <form [formGroup]="filters" (ngSubmit)="applyFilters()" novalidate>
            <div class="filters-grid">
              <mat-form-field appearance="outline">
                <mat-label>ID de usuario</mat-label>
                <input matInput type="number" min="1" formControlName="userId" />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Tipo de acción</mat-label>
                <mat-select formControlName="actionType">
                  <mat-option value="">Todas</mat-option>
                  @for (action of actionTypes; track action) {
                    <mat-option [value]="action">{{ actionLabel(action) }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Desde (UTC)</mat-label>
                <input matInput type="datetime-local" formControlName="from" />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Hasta (UTC)</mat-label>
                <input matInput type="datetime-local" formControlName="to" />
              </mat-form-field>
            </div>

            <div class="filter-actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="loading()">
                <mat-icon>filter_list</mat-icon>
                Aplicar filtros
              </button>
              <button mat-stroked-button type="button" (click)="clearFilters()">
                Limpiar
              </button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" />
      }

      <div class="table-container">
        <table mat-table [dataSource]="entries()" [trackBy]="trackById">
          <ng-container matColumnDef="occurredAt">
            <th mat-header-cell *matHeaderCellDef>Fecha (UTC)</th>
            <td mat-cell *matCellDef="let entry">
              {{ entry.occurredAt | date: 'dd/MM/yyyy HH:mm:ss':'UTC' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="user">
            <th mat-header-cell *matHeaderCellDef>Usuario</th>
            <td mat-cell *matCellDef="let entry">
              <span class="cell-main">{{ entry.userName || 'Usuario desconocido' }}</span>
              <span class="cell-secondary">{{ roleLabel(entry.userRole) }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="action">
            <th mat-header-cell *matHeaderCellDef>Acción</th>
            <td mat-cell *matCellDef="let entry">
              <span [class]="'action-chip action-' + entry.actionType">
                <mat-icon>{{ actionIcon(entry.actionType) }}</mat-icon>
                {{ actionLabel(entry.actionType) }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="document">
            <th mat-header-cell *matHeaderCellDef>Documento</th>
            <td mat-cell *matCellDef="let entry">
              <a [routerLink]="['/audit', entry.documentId]">
                {{ entry.documentTitle ?? 'Documento #' + entry.documentId }}
              </a>
            </td>
          </ng-container>

          <ng-container matColumnDef="version">
            <th mat-header-cell *matHeaderCellDef>Versión</th>
            <td mat-cell *matCellDef="let entry">v{{ entry.documentVersion }}</td>
          </ng-container>

          <ng-container matColumnDef="detail">
            <th mat-header-cell *matHeaderCellDef>Detalle</th>
            <td mat-cell *matCellDef="let entry">
              {{ detail(entry) ?? '—' }}
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>

        @if (!loading() && entries().length === 0) {
          <p class="empty">No hay registros que coincidan con los filtros.</p>
        }

        <mat-paginator
          [length]="total()"
          [pageIndex]="page()"
          [pageSize]="size()"
          [pageSizeOptions]="[10, 20, 50]"
          showFirstLastButtons
          (page)="onPage($event)"
        ></mat-paginator>
      </div>
    </section>
  `,
  styles: `
    .audit-page {
      padding: 1rem;
    }

    .audit-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .audit-header h1 {
      margin: 0;
    }

    .subtitle {
      margin: 0.25rem 0 0;
      opacity: 0.7;
    }

    .total {
      font-weight: 600;
    }

    .filters-card {
      margin-bottom: 1rem;
    }

    .filters-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 0.5rem 1rem;
    }

    mat-form-field {
      width: 100%;
    }

    .filter-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .table-container {
      overflow-x: auto;
      border-radius: 12px;
      background: var(--mat-sys-surface-container);
    }

    table {
      width: 100%;
    }

    .cell-main,
    .cell-secondary {
      display: block;
    }

    .cell-secondary {
      font-size: 0.8rem;
      opacity: 0.7;
    }

    .action-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      white-space: nowrap;
    }

    .action-chip mat-icon {
      color: var(--action-color, var(--mat-sys-primary));
      font-size: 1.1rem;
      width: 1.1rem;
      height: 1.1rem;
    }

    .action-UPLOAD { --action-color: #1565c0; }
    .action-NEW_VERSION { --action-color: #6a1b9a; }
    .action-COMMENT { --action-color: #00838f; }
    .action-SENT_TO_REVIEW { --action-color: #ef6c00; }
    .action-APPROVED { --action-color: #2e7d32; }
    .action-REJECTED { --action-color: #c62828; }
    .action-DELETED { --action-color: #424242; }

    .empty {
      padding: 1rem;
      text-align: center;
      opacity: 0.7;
    }
  `,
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
        const problem = (error as HttpErrorResponse | null)?.error as
          | ProblemDetail
          | undefined;
        this.entries.set([]);
        this.total.set(0);
        this.errorMessage.set(problem?.detail ?? 'No fue posible cargar la auditoría.');
        this.loading.set(false);
      },
    });
  }
}
