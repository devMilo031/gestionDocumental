import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

/** Componente temporal mientras cada feature se implementa en su fase. */
@Component({
  selector: 'app-placeholder',
  template: `
    <section class="placeholder">
      <h1>{{ title }}</h1>
      <p>Este módulo se implementará en una fase posterior del plan.</p>
    </section>
  `,
  styles: `
    .placeholder {
      padding: 2rem;
      border-radius: 12px;
      background: var(--mat-sys-surface-container);
    }
  `,
})
export class PlaceholderComponent {
  private readonly route = inject(ActivatedRoute);

  readonly title: string = this.route.snapshot.data['title'] ?? 'Módulo';
}
