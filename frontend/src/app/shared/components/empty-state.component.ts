import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Estado vacío amable: icono, título, texto y una acción opcional proyectada
 * (`<app-empty-state ...><button mat-flat-button>…</button></app-empty-state>`).
 * Usa las utilidades globales `.gd-empty*` de `styles.scss`.
 */
@Component({
  selector: 'app-empty-state',
  imports: [MatIconModule],
  template: `
    <div class="gd-empty">
      <mat-icon class="gd-empty-icon" aria-hidden="true">{{ icon() }}</mat-icon>
      <p class="gd-empty-title">{{ title() }}</p>
      @if (text()) {
        <p class="gd-empty-text">{{ text() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class EmptyStateComponent {
  readonly icon = input('inbox');
  readonly title = input.required<string>();
  readonly text = input<string | null>(null);
}
