import { HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatTabGroup } from '@angular/material/tabs';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { Role } from '../../core/models/role.model';
import { AuthService } from '../../core/services/auth.service';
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
  let open: ReturnType<typeof vi.fn>;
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
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));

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
          },
        },
        { provide: MatDialog, useValue: { open } },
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
});
