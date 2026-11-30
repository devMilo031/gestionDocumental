import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  AuditEntryResponse,
  DocumentResponse,
  DocumentVersionResponse,
} from './document.model';
import { DocumentService } from './document.service';

const document: DocumentResponse = {
  id: 4,
  title: 'contrato.pdf',
  folderId: 3,
  currentVersion: 2,
  status: 'DRAFT',
  createdAt: '2026-11-26T10:00:00Z',
};

const version: DocumentVersionResponse = {
  id: 20,
  versionNumber: 2,
  originalFilename: 'contrato.pdf',
  contentType: 'application/pdf',
  sizeBytes: 1024,
  checksumSha256: 'abc',
  createdAt: '2026-11-26T10:00:00Z',
};

const auditEntry: AuditEntryResponse = {
  id: 30,
  documentId: 4,
  userName: 'Ana',
  userRole: 'ROLE_UPLOADER',
  actionType: 'UPLOAD',
  documentVersion: 1,
  metadata: {},
  occurredAt: '2026-11-26T10:00:00Z',
};

describe('DocumentService', () => {
  let service: DocumentService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DocumentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('consulta detalle, versiones y auditoría', () => {
    const detail = {
      ...document,
      assignedReviewerId: 12,
      currentVersionFile: version,
    };
    service.getById(4).subscribe((response) => expect(response).toEqual(detail));
    httpMock.expectOne('/api/documents/4').flush(detail);

    service.versions(4).subscribe((versions) => expect(versions).toEqual([version]));
    httpMock.expectOne('/api/documents/4/versions').flush([version]);

    service.audit(4).subscribe((entries) => expect(entries).toEqual([auditEntry]));
    httpMock.expectOne('/api/documents/4/audit').flush([auditEntry]);
  });

  it('realiza el borrado lógico con DELETE', () => {
    service.delete(4).subscribe();
    const request = httpMock.expectOne('/api/documents/4');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('abre la URL devuelta por el backend y envía la versión', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    service.download(4, 2).subscribe((url) => expect(url).toBe('https://s3.local/contrato'));

    const request = httpMock.expectOne(
      (candidate) => candidate.url === '/api/documents/4/download',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('version')).toBe('2');
    request.flush({ url: 'https://s3.local/contrato' });

    expect(open).toHaveBeenCalledWith(
      'https://s3.local/contrato',
      '_blank',
      'noopener,noreferrer',
    );
    open.mockRestore();
  });

  it('descarga la versión actual cuando no se indica versión', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    service.download(4).subscribe();

    const request = httpMock.expectOne('/api/documents/4/download');
    expect(request.request.params.keys()).toEqual([]);
    request.flush({ url: 'https://s3.local/contrato' });
    expect(open).toHaveBeenCalledOnce();
    open.mockRestore();
  });

  it('sube FormData con folderId y files[] y solicita progreso', () => {
    const file = new File(['contenido'], 'contrato.pdf', {
      type: 'application/pdf',
    });

    service.upload(3, [file]).subscribe();

    const request = httpMock.expectOne('/api/documents');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.reportProgress).toBe(true);

    const body = request.request.body as FormData;
    expect(body.get('folderId')).toBe('3');
    const uploaded = body.getAll('files[]') as File[];
    expect(uploaded).toHaveLength(1);
    expect(uploaded[0].name).toBe('contrato.pdf');
    request.flush([document]);
  });

  it('envía a revisión con revisor y nota opcional', () => {
    service
      .sendToReview(4, { reviewerId: 12, note: 'Revisar cláusula 3' })
      .subscribe((response) => expect(response.status).toBe('IN_REVIEW'));

    const request = httpMock.expectOne('/api/documents/4/send-to-review');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      reviewerId: 12,
      note: 'Revisar cláusula 3',
    });
    request.flush({ ...document, status: 'IN_REVIEW' });
  });

  it('sube una nueva versión en el campo file y solicita progreso', () => {
    const file = new File(['nuevo'], 'contrato-v2.pdf', {
      type: 'application/pdf',
    });

    service.uploadNewVersion(4, file).subscribe();

    const request = httpMock.expectOne('/api/documents/4/versions');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.reportProgress).toBe(true);
    const body = request.request.body as FormData;
    expect((body.get('file') as File).name).toBe('contrato-v2.pdf');
    request.flush(version);
  });
});
