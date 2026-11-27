import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { catchError, forkJoin, map, of } from 'rxjs';
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { NotificationService } from '../../core/services/notification.service';
import {
  DOCUMENT_STATUS_LABELS,
  DocumentResponse,
  DocumentStatus,
} from '../documents/document.model';
import { DocumentService } from '../documents/document.service';
import { FolderNodeResponse } from '../folders/folder.model';
import { FolderService } from '../folders/folder.service';
import { ApprovalService } from './approval.service';
import {
  ReviewDecisionComponent,
  ReviewDecisionDialogData,
  ReviewDecisionDialogResult,
} from './review-decision.component';

interface QueueRow extends DocumentResponse {
  folderName: string;
  sentAt: string | null;
}

/** Bandeja de documentos asignados al revisor (HU-04). */
@Component({
  selector: 'app-review-queue',
  imports: [
    DatePipe,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatTableModule,
  ],
  templateUrl: './review-queue.component.html',
  styleUrl: './review-queue.component.scss',
})
export class ReviewQueueComponent implements OnInit {
  private readonly approvalService = inject(ApprovalService);
  private readonly documentService = inject(DocumentService);
  private readonly folderService = inject(FolderService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly rows = signal<QueueRow[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly columns = [
    'title',
    'folderName',
    'currentVersion',
    'sentAt',
    'status',
    'actions',
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      queue: this.approvalService.queue(),
      folders: this.folderService.tree(),
    }).subscribe({
      next: ({ queue, folders }) => {
        const names = new Map<number, string>();
        collectFolderNames(folders, names);
        this.rows.set(
          queue.map((document) => ({
            ...document,
            folderName: names.get(document.folderId) ?? `#${document.folderId}`,
            sentAt: null,
          })),
        );
        this.loading.set(false);
        this.loadSentDates(queue);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          detailOf(error) ?? 'No fue posible cargar la bandeja de revisión.',
        );
        this.rows.set([]);
        this.loading.set(false);
      },
    });
  }

  review(row: QueueRow): void {
    const document: DocumentResponse = {
      id: row.id,
      title: row.title,
      folderId: row.folderId,
      currentVersion: row.currentVersion,
      status: row.status,
      createdAt: row.createdAt,
    };
    this.dialog
      .open<
        ReviewDecisionComponent,
        ReviewDecisionDialogData,
        ReviewDecisionDialogResult
      >(ReviewDecisionComponent, { data: { document }, width: '560px' })
      .afterClosed()
      .subscribe((result) => {
        if (!result) {
          return;
        }
        this.notification.info(
          result === 'APPROVED'
            ? 'Documento aprobado correctamente.'
            : 'Documento devuelto al cargador con sus comentarios.',
        );
        this.reload();
      });
  }

  statusLabel(status: DocumentStatus): string {
    return DOCUMENT_STATUS_LABELS[status];
  }

  /** La fecha de envío sale del evento SENT_TO_REVIEW, no de la creación. */
  private loadSentDates(queue: DocumentResponse[]): void {
    if (queue.length === 0) {
      return;
    }

    forkJoin(
      queue.map((document) =>
        this.documentService.audit(document.id).pipe(
          map((entries) => ({
            id: document.id,
            sentAt:
              entries.find((entry) => entry.actionType === 'SENT_TO_REVIEW')
                ?.occurredAt ?? null,
          })),
          catchError(() => of({ id: document.id, sentAt: null })),
        ),
      ),
    ).subscribe((results) => {
      const dates = new Map<number, string | null>(
        results.map((result) => [result.id, result.sentAt]),
      );
      this.rows.update((rows) =>
        rows.map((row) => ({ ...row, sentAt: dates.get(row.id) ?? null })),
      );
    });
  }
}

function collectFolderNames(
  nodes: readonly FolderNodeResponse[],
  names: Map<number, string>,
): void {
  for (const node of nodes) {
    names.set(node.id, node.name);
    collectFolderNames(node.children ?? [], names);
  }
}

function detailOf(error: unknown): string | null {
  const problem = (error as HttpErrorResponse | null)?.error as
    | ProblemDetail
    | undefined;
  return problem?.detail ?? null;
}
