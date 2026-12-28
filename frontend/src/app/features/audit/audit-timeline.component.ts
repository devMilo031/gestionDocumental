import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ROLE_LABELS, Role } from '../../core/models/role.model';
import { problemMessage } from '../../core/utils/problem-message';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
import { AuditEntryResponse } from '../documents/document.model';
import {
  auditActionIcon,
  auditActionLabel,
  auditDetail,
} from './audit.model';
import { AuditService } from './audit.service';

/** Línea de tiempo descendente de un documento, eliminado incluido (HU-05). */
@Component({
  selector: 'app-audit-timeline',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    RouterLink,
    EmptyStateComponent,
    ErrorAlertComponent,
  ],
  templateUrl: './audit-timeline.component.html',
  styleUrl: './audit-timeline.component.scss',
})
export class AuditTimelineComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly auditService = inject(AuditService);
  private readonly routeId = Number(this.route.snapshot.paramMap.get('id'));

  /** Modo embebido: el detalle ya cargó el historial y lo paso por input. */
  readonly entries = input<AuditEntryResponse[] | null>(null);
  readonly documentId = input<number | null>(null);
  readonly showFullLink = input(false);

  /** Página propia (`/audit/:id`) o pestaña dentro del detalle. */
  readonly standalone = computed(() => this.entries() === null);

  private readonly loaded = signal<AuditEntryResponse[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly effectiveId = computed(() => {
    const provided = this.documentId();
    if (provided !== null) {
      return provided;
    }
    return Number.isInteger(this.routeId) && this.routeId > 0 ? this.routeId : null;
  });

  readonly visibleEntries = computed(() => {
    const source = this.entries() ?? this.loaded();
    return [...source].sort(
      (a, b) =>
        Date.parse(b.occurredAt) - Date.parse(a.occurredAt) || b.id - a.id,
    );
  });

  readonly title = computed(() => this.visibleEntries()[0]?.documentTitle ?? null);

  constructor() {
    effect(() => {
      if (this.entries() !== null) {
        return;
      }
      const id = this.effectiveId();
      if (id === null) {
        this.errorMessage.set('Identificador de documento no válido.');
        return;
      }
      this.load(id);
    });
  }

  actionIcon(actionType: string): string {
    return auditActionIcon(actionType);
  }

  actionLabel(actionType: string): string {
    return auditActionLabel(actionType);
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

  private load(documentId: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.auditService.timeline(documentId).subscribe({
      next: (entries) => {
        this.loaded.set(entries);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loaded.set([]);
        this.errorMessage.set(
          problemMessage(error, 'No fue posible cargar la auditoría del documento.'),
        );
        this.loading.set(false);
      },
    });
  }
}
