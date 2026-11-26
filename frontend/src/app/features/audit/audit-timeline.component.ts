import { Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute } from '@angular/router';

/** Esqueleto real de la ruta de auditoría; se completa en Fase 4 (HU-05). */
@Component({
  selector: 'app-audit-timeline',
  imports: [MatCardModule],
  template: `
    <mat-card class="skeleton">
      <mat-card-header>
        <mat-card-title>Trazabilidad del documento</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <p>Disponible en fases posteriores.</p>
        @if (documentId) {
          <p>Identificador de ruta: <strong>{{ documentId }}</strong></p>
        }
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .skeleton {
      max-width: 640px;
      margin: 1rem auto;
    }
  `,
})
export class AuditTimelineComponent {
  private readonly route = inject(ActivatedRoute);

  readonly documentId = this.route.snapshot.paramMap.get('id');
}
