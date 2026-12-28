import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Mensaje de error reutilizable, normalmente con el `detail` del ProblemDetail (RFC 7807). */
@Component({
  selector: 'app-error-alert',
  imports: [MatIconModule],
  template: `
    @if (message()) {
      <p class="error-alert" role="alert">
        <mat-icon>error_outline</mat-icon>
        <span>{{ message() }}</span>
      </p>
    }
  `,
  styles: `
    .error-alert {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0 0 1rem;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }

    mat-icon {
      flex-shrink: 0;
    }
  `,
})
export class ErrorAlertComponent {
  readonly message = input<string | null>(null);
}
