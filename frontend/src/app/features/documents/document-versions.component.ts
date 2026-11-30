import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { DocumentVersionResponse } from './document.model';
import { DocumentService } from './document.service';

/** Historial de versiones con descarga directa de cada archivo (HU-05/HU-03). */
@Component({
  selector: 'app-document-versions',
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
  ],
  template: `
    @if (versions().length === 0) {
      <p class="hint">Todavía no hay versiones registradas.</p>
    } @else {
      <table
        mat-table
        [dataSource]="versions()"
        [trackBy]="trackById"
        class="versions-table"
      >
        <ng-container matColumnDef="versionNumber">
          <th mat-header-cell *matHeaderCellDef>Versión</th>
          <td mat-cell *matCellDef="let version">v{{ version.versionNumber }}</td>
        </ng-container>

        <ng-container matColumnDef="originalFilename">
          <th mat-header-cell *matHeaderCellDef>Archivo</th>
          <td mat-cell *matCellDef="let version">{{ version.originalFilename }}</td>
        </ng-container>

        <ng-container matColumnDef="sizeBytes">
          <th mat-header-cell *matHeaderCellDef>Tamaño</th>
          <td mat-cell *matCellDef="let version">
            {{ version.sizeBytes | number }} B
          </td>
        </ng-container>

        <ng-container matColumnDef="checksumSha256">
          <th mat-header-cell *matHeaderCellDef>SHA-256</th>
          <td mat-cell *matCellDef="let version">
            <code [title]="version.checksumSha256">
              {{ version.checksumSha256.slice(0, 12) }}…
            </code>
          </td>
        </ng-container>

        <ng-container matColumnDef="createdAt">
          <th mat-header-cell *matHeaderCellDef>Fecha</th>
          <td mat-cell *matCellDef="let version">
            {{ version.createdAt | date: 'medium' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>Acciones</th>
          <td mat-cell *matCellDef="let version">
            <button
              mat-button
              type="button"
              (click)="download(version)"
              [attr.aria-label]="'Descargar versión ' + version.versionNumber"
            >
              <mat-icon>download</mat-icon>
              Descargar
            </button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let version; columns: columns"></tr>
      </table>
    }
  `,
  styles: `
    .versions-table {
      width: 100%;
    }

    code {
      font-size: 0.8rem;
    }

    .hint {
      padding: 0.75rem 0;
      opacity: 0.7;
    }
  `,
})
export class DocumentVersionsComponent {
  private readonly documentService = inject(DocumentService);

  readonly documentId = input.required<number>();
  readonly versions = input.required<DocumentVersionResponse[]>();

  readonly columns = [
    'versionNumber',
    'originalFilename',
    'sizeBytes',
    'checksumSha256',
    'createdAt',
    'actions',
  ];

  download(version: DocumentVersionResponse): void {
    this.documentService
      .download(this.documentId(), version.versionNumber)
      .subscribe({ error: () => undefined });
  }

  trackById(_index: number, version: DocumentVersionResponse): number {
    return version.id;
  }
}
