import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { DocumentVersionResponse } from './document.model';
import { DocumentService } from './document.service';

const SIZE_FORMAT = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });

/** Tamaño legible: "512 B", "2 KB", "1,5 MB". */
export function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  return kb < 1024
    ? `${SIZE_FORMAT.format(kb)} KB`
    : `${SIZE_FORMAT.format(kb / 1024)} MB`;
}

/** Historial de versiones con descarga directa de cada archivo (HU-05/HU-03). */
@Component({
  selector: 'app-document-versions',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    EmptyStateComponent,
  ],
  template: `
    @if (versions().length === 0) {
      <app-empty-state icon="history" title="Todavía no hay versiones registradas" />
    } @else {
      <div class="table-scroll">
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
            {{ formatSize(version.sizeBytes) }}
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
            {{ version.createdAt | date: 'dd/MM/yyyy HH:mm' }}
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
      </div>
    }
  `,
  styles: `
    .table-scroll {
      overflow-x: auto;
    }

    .versions-table {
      --mat-table-background-color: transparent;
      width: 100%;
      white-space: nowrap;
    }

    code {
      font-size: 0.8rem;
    }
  `,
})
export class DocumentVersionsComponent {
  private readonly documentService = inject(DocumentService);

  readonly documentId = input.required<number>();
  readonly versions = input.required<DocumentVersionResponse[]>();

  protected readonly formatSize = formatSize;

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
