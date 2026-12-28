import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { AuthService } from '../../core/services/auth.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';
import { DocumentResponse } from '../documents/document.model';
import { DocumentService } from '../documents/document.service';
import {
  FolderFormDialog,
  FolderFormDialogData,
  FolderFormDialogResult,
} from './folder-form.dialog';
import { FolderUploadComponent } from './folder-upload.component';
import {
  FlatFolderNode,
  FolderBreadcrumb,
  FolderNodeResponse,
} from './folder.model';
import { FolderService } from './folder.service';

interface BreadcrumbItem {
  id: number | null;
  name: string;
}

function flattenTree(
  nodes: readonly FolderNodeResponse[],
  depth = 0,
): FlatFolderNode[] {
  return nodes.flatMap((node) => [
    { id: node.id, name: node.name, depth },
    ...flattenTree(node.children ?? [], depth + 1),
  ]);
}

function findNode(
  nodes: readonly FolderNodeResponse[],
  id: number,
): FolderNodeResponse | undefined {
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }
    const nested = findNode(node.children ?? [], id);
    if (nested) {
      return nested;
    }
  }
  return undefined;
}

function errorMessage(error: unknown, fallback: string): string {
  const problem = (error as HttpErrorResponse | null)?.error as
    | ProblemDetail
    | undefined;
  return problem?.detail ?? fallback;
}

/** HU-06: explorador con árbol, breadcrumbs, alta de carpeta y carga de archivos. */
@Component({
  selector: 'app-folder-explorer',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    EmptyStateComponent,
    ErrorAlertComponent,
    FolderUploadComponent,
    RelativeTimePipe,
    StatusChipComponent,
  ],
  templateUrl: './folder-explorer.component.html',
  styleUrl: './folder-explorer.component.scss',
})
export class FolderExplorerComponent implements OnInit {
  private readonly folderService = inject(FolderService);
  private readonly documentService = inject(DocumentService);
  private readonly dialog = inject(MatDialog);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly tree = signal<FolderNodeResponse[]>([]);
  readonly currentFolder = signal<FolderNodeResponse | null>(null);
  readonly breadcrumbs = signal<FolderBreadcrumb[]>([]);
  readonly documents = signal<DocumentResponse[]>([]);
  readonly loadingTree = signal(false);
  readonly loadingDocuments = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly currentFolderId = computed(() => this.currentFolder()?.id ?? null);
  readonly isRoot = computed(() => this.currentFolderId() === null);
  readonly canWrite = computed(() =>
    this.authService.hasAnyRole(['ROLE_ADMIN', 'ROLE_UPLOADER']),
  );
  readonly flatNodes = computed(() => flattenTree(this.tree()));
  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => [
    { id: null, name: 'Inicio' },
    ...this.breadcrumbs(),
  ]);

  ngOnInit(): void {
    this.loadTree();
  }

  /** Navega a una carpeta del árbol o al raíz (id null) desde las migas de pan. */
  goToFolder(id: number | null, name?: string): void {
    if (id === this.currentFolderId()) {
      return;
    }

    const folder =
      id === null
        ? null
        : (findNode(this.tree(), id) ?? {
            id,
            name: name ?? `#${id}`,
            parentId: null,
            children: [],
          });
    this.currentFolder.set(folder);
    this.errorMessage.set(null);

    if (id === null) {
      this.breadcrumbs.set([]);
      this.documents.set([]);
      return;
    }

    this.loadBreadcrumbs(id);
    this.loadDocuments(id);
  }

  openCreateDialog(): void {
    const data: FolderFormDialogData = {
      parentId: this.currentFolderId(),
      folders: this.flatNodes(),
    };
    this.dialog
      .open<FolderFormDialog, FolderFormDialogData, FolderFormDialogResult>(
        FolderFormDialog,
        { data, width: '480px' },
      )
      .afterClosed()
      .subscribe((created) => {
        if (created) {
          this.loadTree();
        }
      });
  }

  onUploaded(): void {
    const folderId = this.currentFolderId();
    if (folderId !== null) {
      this.loadDocuments(folderId);
    }
  }

  viewDocument(doc: DocumentResponse): void {
    void this.router.navigate(['/documents', doc.id]);
  }

  downloadDocument(doc: DocumentResponse): void {
    this.documentService.download(doc.id, doc.currentVersion).subscribe({
      error: (error: unknown) =>
        this.errorMessage.set(errorMessage(error, 'No fue posible descargar el documento.')),
    });
  }

  private loadTree(): void {
    this.loadingTree.set(true);
    this.folderService.tree().subscribe({
      next: (nodes) => {
        this.tree.set(nodes);
        const current = this.currentFolder();
        if (current) {
          this.currentFolder.set(findNode(nodes, current.id) ?? current);
        }
        this.loadingTree.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(errorMessage(error, 'No fue posible cargar las carpetas.'));
        this.loadingTree.set(false);
      },
    });
  }

  private loadBreadcrumbs(id: number): void {
    this.folderService.breadcrumbs(id).subscribe({
      next: (crumbs) => this.breadcrumbs.set(crumbs),
      error: () => this.breadcrumbs.set([]),
    });
  }

  private loadDocuments(id: number): void {
    this.loadingDocuments.set(true);
    this.folderService.documents(id).subscribe({
      next: (documents) => {
        this.documents.set(documents);
        this.loadingDocuments.set(false);
      },
      error: (error: unknown) => {
        this.documents.set([]);
        this.errorMessage.set(
          errorMessage(error, 'No fue posible cargar los documentos de la carpeta.'),
        );
        this.loadingDocuments.set(false);
      },
    });
  }
}
