import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatTabGroup } from '@angular/material/tabs';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { Role } from '../../core/models/role.model';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import {
  AuditEntryResponse,
  DocumentDetailResponse,
  DocumentStatus,
  DocumentVersionResponse,
} from './document.model';
import { DocumentService } from './document.service';
import { DocumentDetailComponent } from './document-detail.component';
import { SendToReviewDialog } from './send-to-review.dialog';

const version: DocumentVersionResponse = {
  id: 20,
  versionNumber: 1,
  originalFilename: 'contrato.pdf',
  contentType: 'application/pdf',
  sizeBytes: 1024,
  checksumSha256: 'abcdef1234567890',
  createdAt: '2026-11-26T10:00:00Z',
};

const auditEntry = (actionType: string, id = 30): AuditEntryResponse => ({
  id,
  documentId: 42,
  userName: 'Ana',
  userRole: 'ROLE_UPLOADER',
  actionType,
  documentVersion: 1,
  metadata: actionType === 'REJECTED' ? { comment: 'Falta la cláusula 3' } : {},
  occurredAt: '2026-11-26T10:00:00Z',
});

function detailOf(status: DocumentStatus): DocumentDetailResponse {
  return {
    id: 42,
    title: 'contrato.pdf',
    folderId: 21,
    currentVersion: 1,
    status,
    assignedReviewerId: status === 'DRAFT' ? null : 12,
    createdAt: '2026-11-26T10:00:00Z',
    currentVersionFile: version,
  };
}

describe('DocumentDetailComponent (HU-03/HU-04)', () => {
  let getById: ReturnType<typeof vi.fn>;
  let listVersions: ReturnType<typeof vi.fn>;
  let listAudit: ReturnType<typeof vi.fn>;
  let download: ReturnType<typeof vi.fn>;
  let uploadNewVersion: ReturnType<typeof vi.fn>;
  let deleteDoc: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;
  let go: ReturnType<typeof vi.fn>;
  let info: ReturnType<typeof vi.fn>;
  let fixture: ReturnType<
    typeof TestBed.createComponent<DocumentDetailComponent>
  >;
  let component: DocumentDetailComponent;

  async function configure(
    status: DocumentStatus = 'DRAFT',
    role: Role = 'ROLE_UPLOADER',
    entries: AuditEntryResponse[] = [
      auditEntry('UPLOAD', 30),
      auditEntry('SENT_TO_REVIEW', 31),
      auditEntry('REJECTED', 32),
    ],
  ): Promise<void> {
    TestBed.resetTestingModule();
    getById = vi.fn(() => of(detailOf(status)));
    listVersions = vi.fn(() => of([version]));
    listAudit = vi.fn(() => of(entries));
    download = vi.fn(() => of('https://s3.local/contrato'));
    uploadNewVersion = vi.fn(() =>
      of(new HttpResponse({ status: 201, body: version })),
    );
    deleteDoc = vi.fn(() => of(void 0));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));
    go = vi.fn();
    info = vi.fn();

    await TestBed.configureTestingModule({
      imports: [DocumentDetailComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '42' }) } },
        },
        {
          provide: AuthService,
          useValue: {
            hasAnyRole: (roles: readonly Role[]) => roles.includes(role),
            currentUser: () => null,
          },
        },
        {
          provide: DocumentService,
          useValue: {
            getById,
            versions: listVersions,
            audit: listAudit,
            download,
            uploadNewVersion,
            delete: deleteDoc,
          },
        },
        { provide: MatDialog, useValue: { open } },
        { provide: Router, useValue: { navigate: go } },
        { provide: NotificationService, useValue: { info, error: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('carga detalle, versiones e historial con las acciones recientes', async () => {
    await configure();

    expect(getById).toHaveBeenCalledWith(42);
    expect(listVersions).toHaveBeenCalledWith(42);
    expect(listAudit).toHaveBeenCalledWith(42);
    const tabs = fixture.debugElement.query(By.directive(MatTabGroup))
      .componentInstance as MatTabGroup;
    tabs.selectedIndex = 2;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('contrato.pdf');
    expect(text).toContain('Información');
    expect(text).toContain('Versiones');
    expect(text).toContain('Historial');
    expect(text).toContain('Enviado a revisión');
    expect(text).toContain('Devuelto con cambios');
    expect(text).toContain('Falta la cláusula 3');
  });

  it('muestra los botones de envío y nueva versión según estado y rol', async () => {
    await configure('CHANGES_REQUESTED');
    let text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Enviar a revisión');
    expect(text).toContain('Subir nueva versión');

    await configure('CHANGES_REQUESTED', 'ROLE_APPROVER');
    text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Enviar a revisión');
    expect(text).not.toContain('Subir nueva versión');
  });

  it('oculta la edición y avisa del bloqueo en IN_REVIEW y APPROVED', async () => {
    await configure('IN_REVIEW');
    let text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Enviar a revisión');
    expect(text).not.toContain('Subir nueva versión');
    expect(text).toContain('bloqueado');

    await configure('APPROVED');
    text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Enviar a revisión');
    expect(text).toContain('bloqueado');
  });

  it('abre el diálogo de envío y recarga tras confirmar', async () => {
    await configure();
    open.mockReturnValue({
      afterClosed: () => of(detailOf('IN_REVIEW')),
    });

    component.openSendDialog();

    expect(open).toHaveBeenCalledWith(
      SendToReviewDialog,
      { data: { documentId: 42, title: 'contrato.pdf' }, width: '520px' },
    );
    expect(getById).toHaveBeenCalledTimes(2);
  });

  it('sube una nueva versión desde CHANGES_REQUESTED y recarga', async () => {
    await configure('CHANGES_REQUESTED');
    const file = new File(['v2'], 'contrato-v2.pdf', {
      type: 'application/pdf',
    });
    const input = { files: [file], value: 'contrato-v2.pdf' };

    component.onVersionFileChange({ target: input } as unknown as Event);

    expect(uploadNewVersion).toHaveBeenCalledWith(42, file);
    expect(getById).toHaveBeenCalledTimes(2);
    expect(component.uploading()).toBe(false);
  });

  it('rechaza una extensión no permitida antes de llamar al backend', async () => {
    await configure('CHANGES_REQUESTED');
    const file = new File(['virus'], 'virus.exe');
    const input = { files: [file], value: 'virus.exe' };

    component.onVersionFileChange({ target: input } as unknown as Event);

    expect(component.errorMessage()).toBe(
      'Solo se permiten archivos .pdf, .docx o .xlsx.',
    );
    expect(uploadNewVersion).not.toHaveBeenCalled();
  });

  it('descarga la versión actual', async () => {
    await configure();

    component.download();

    expect(download).toHaveBeenCalledWith(42, 1);
  });

  it('ofrece Eliminar solo en estados editables y con rol de carga', async () => {
    await configure('DRAFT', 'ROLE_UPLOADER');
    expect(fixture.nativeElement.textContent).toContain('Eliminar');

    await configure('CHANGES_REQUESTED', 'ROLE_ADMIN');
    expect(fixture.nativeElement.textContent).toContain('Eliminar');

    await configure('IN_REVIEW', 'ROLE_UPLOADER');
    expect(fixture.nativeElement.textContent).not.toContain('Eliminar');

    await configure('APPROVED', 'ROLE_UPLOADER');
    expect(fixture.nativeElement.textContent).not.toContain('Eliminar');

    await configure('DRAFT', 'ROLE_APPROVER');
    expect(fixture.nativeElement.textContent).not.toContain('Eliminar');
  });

  it('confirma el borrado lógico, notifica y vuelve al explorador', async () => {
    await configure('DRAFT');
    open.mockReturnValue({ afterClosed: () => of(true) });

    component.deleteDocument();

    expect(open).toHaveBeenCalledWith(
      ConfirmDialogComponent,
      expect.objectContaining({
        width: '480px',
        data: expect.objectContaining({
          title: 'Eliminar documento',
          message:
            'El documento dejará de verse en la carpeta. El historial de auditoría se conserva.',
        }),
      }),
    );
    expect(deleteDoc).toHaveBeenCalledWith(42);
    expect(info).toHaveBeenCalledWith('Documento eliminado correctamente.');
    expect(go).toHaveBeenCalledWith(['/folders']);
  });

  it('no elimina si se cancela el diálogo', async () => {
    await configure('DRAFT');
    open.mockReturnValue({ afterClosed: () => of(false) });

    component.deleteDocument();

    expect(deleteDoc).not.toHaveBeenCalled();
    expect(go).not.toHaveBeenCalled();
  });

  it('muestra el detail del ProblemDetail si el borrado falla', async () => {
    await configure('DRAFT');
    deleteDoc.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 409,
          error: { detail: 'El documento no puede eliminarse en revisión' },
        }),
      ),
    );
    open.mockReturnValue({ afterClosed: () => of(true) });

    component.deleteDocument();

    expect(component.errorMessage()).toBe(
      'El documento no puede eliminarse en revisión',
    );
    expect(go).not.toHaveBeenCalled();
  });

  it('explica el conflicto 409 y permite recargar', async () => {
    await configure('DRAFT');
    deleteDoc.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 409,
          error: { code: 'DOCUMENT_CONFLICT', detail: 'Texto técnico' },
        }),
      ),
    );
    open.mockReturnValue({ afterClosed: () => of(true) });

    component.deleteDocument();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Alguien modificó este documento mientras lo veías.',
    );
    fixture.nativeElement.querySelector('.reload').click();
    fixture.detectChanges();
    expect(getById).toHaveBeenCalledTimes(2);
    expect(component.errorMessage()).toBeNull();
    expect(fixture.nativeElement.querySelector('.reload')).toBeNull();
  });

  it('mantiene el documento visible mientras recarga', async () => {
    await configure('DRAFT');
    getById.mockReturnValue(NEVER);

    component.reload();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('mat-progress-bar')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('contrato.pdf');
  });

  it('deja un solo botón principal cuando se pidieron cambios', async () => {
    await configure('CHANGES_REQUESTED');

    const filled = fixture.nativeElement.querySelectorAll('.actions .mat-mdc-unelevated-button');
    expect(filled).toHaveLength(1);
    expect(filled[0].textContent).toContain('Subir nueva versión');
  });
});
