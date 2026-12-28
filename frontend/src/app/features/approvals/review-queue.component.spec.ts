import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { NEVER, of, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { AuditEntryResponse, DocumentResponse } from '../documents/document.model';
import { DocumentService } from '../documents/document.service';
import { FolderNodeResponse } from '../folders/folder.model';
import { FolderService } from '../folders/folder.service';
import { ApprovalService } from './approval.service';
import { ReviewDecisionComponent } from './review-decision.component';
import { ReviewQueueComponent } from './review-queue.component';

const pending: DocumentResponse = {
  id: 18,
  title: 'contrato.pdf',
  folderId: 21,
  currentVersion: 2,
  status: 'IN_REVIEW',
  createdAt: '2026-11-26T10:00:00Z',
};

const folders: FolderNodeResponse[] = [
  { id: 21, name: 'Contratos', parentId: null, children: [] },
];

const sentEvent: AuditEntryResponse = {
  id: 37,
  documentId: 18,
  userName: 'Ana',
  userRole: 'ROLE_UPLOADER',
  actionType: 'SENT_TO_REVIEW',
  documentVersion: 2,
  metadata: {},
  occurredAt: '2026-11-26T12:00:00Z',
};

describe('ReviewQueueComponent (HU-04)', () => {
  let queue: ReturnType<typeof vi.fn>;
  let tree: ReturnType<typeof vi.fn>;
  let audit: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;
  let info: ReturnType<typeof vi.fn>;

  async function configure(
    overrides: Partial<ApprovalService> = {},
    auditResult: AuditEntryResponse[] = [sentEvent],
  ): Promise<void> {
    TestBed.resetTestingModule();
    queue = vi.fn(() => of([pending]));
    tree = vi.fn(() => of(folders));
    audit = vi.fn(() => of(auditResult));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));
    info = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ReviewQueueComponent],
      providers: [
        provideNoopAnimations(),
        { provide: ApprovalService, useValue: { queue, ...overrides } },
        { provide: FolderService, useValue: { tree } },
        { provide: DocumentService, useValue: { audit } },
        { provide: MatDialog, useValue: { open } },
        { provide: NotificationService, useValue: { info } },
      ],
    }).compileComponents();
  }

  it('muestra título, carpeta, versión, fecha de envío y estado', async () => {
    await configure();
    const fixture = TestBed.createComponent(ReviewQueueComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(queue).toHaveBeenCalledOnce();
    expect(audit).toHaveBeenCalledWith(18);
    expect(text).toContain('contrato.pdf');
    expect(text).toContain('Contratos');
    expect(text).toContain('v2');
    expect(text).toContain('En revisión');
    expect(text).toContain('Revisar');
    expect(fixture.componentInstance.rows()[0].sentAt).toBe(
      '2026-11-26T12:00:00Z',
    );
  });

  it('avisa cuando la bandeja está vacía', async () => {
    await configure({ queue: () => of([]) });
    const fixture = TestBed.createComponent(ReviewQueueComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('¡Todo al día!');
    expect(fixture.nativeElement.textContent).toContain(
      'No hay documentos esperando tu revisión.',
    );
  });

  it('abre el dictamen, confirma y recarga la bandeja', async () => {
    await configure();
    const fixture = TestBed.createComponent(ReviewQueueComponent);
    fixture.detectChanges();
    open.mockReturnValue({ afterClosed: () => of('RETURNED') });

    fixture.componentInstance.review(fixture.componentInstance.rows()[0]);

    expect(open).toHaveBeenCalledWith(ReviewDecisionComponent, {
      data: { document: pending },
      width: '560px',
    });
    expect(info).toHaveBeenCalledWith(
      'Documento devuelto al cargador con sus comentarios.',
    );
    expect(queue).toHaveBeenCalledTimes(2);
  });

  it('muestra el detalle si la bandeja no se puede cargar', async () => {
    const fail = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { code: 'ACCESS_DENIED', detail: 'Acceso denegado' },
          }),
      );
    await configure({ queue: vi.fn(fail) });
    const fixture = TestBed.createComponent(ReviewQueueComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Acceso denegado');
    expect(fixture.nativeElement.textContent).not.toContain('¡Todo al día!');
    expect(fixture.componentInstance.loading()).toBe(false);
  });

  it('deja la fecha en blanco si no hay evento de envío', async () => {
    await configure({}, []);
    const fixture = TestBed.createComponent(ReviewQueueComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.rows()[0].sentAt).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('—');
  });

  it('mantiene las filas visibles mientras recarga', async () => {
    await configure();
    const fixture = TestBed.createComponent(ReviewQueueComponent);
    fixture.detectChanges();
    queue.mockReturnValue(NEVER);

    fixture.componentInstance.reload();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('mat-progress-bar')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.gd-doc-row')).toHaveLength(1);
  });
});
