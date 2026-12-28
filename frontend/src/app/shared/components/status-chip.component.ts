import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  DOCUMENT_STATUS_LABELS,
  DocumentStatus,
} from '../../features/documents/document.model';

/** Icono de cada estado (FASE-5 §6.1): el color nunca es la única señal. */
export const DOCUMENT_STATUS_ICONS: Record<DocumentStatus, string> = {
  DRAFT: 'edit_note',
  IN_REVIEW: 'hourglass_top',
  APPROVED: 'verified',
  CHANGES_REQUESTED: 'rate_review',
};

/** Chip de estado del documento, común a explorador, detalle y bandeja. */
@Component({
  selector: 'app-status-chip',
  imports: [MatIconModule],
  template: `
    <span [class]="'status-chip status-' + status()">
      <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
      <span class="status-label">{{ label() }}</span>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    .status-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.125rem 0.625rem 0.125rem 0.5rem;
      border-radius: 999px;
      font: var(--mat-sys-label-medium);
      white-space: nowrap;
    }

    mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    .status-DRAFT {
      background: var(--mat-sys-surface-container-highest);
      color: var(--mat-sys-on-surface-variant);
    }

    .status-IN_REVIEW {
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }

    .status-APPROVED {
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }

    .status-CHANGES_REQUESTED {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class StatusChipComponent {
  readonly status = input.required<DocumentStatus>();
  readonly icon = computed(() => DOCUMENT_STATUS_ICONS[this.status()]);
  readonly label = computed(() => DOCUMENT_STATUS_LABELS[this.status()]);
}
