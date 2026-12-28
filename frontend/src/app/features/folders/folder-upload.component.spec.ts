import {
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpResponse,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Subject } from 'rxjs';
import {
  ALLOWED_FILE_EXTENSIONS,
  DocumentResponse,
  MAX_FILE_SIZE_BYTES,
} from '../documents/document.model';
import { DocumentService } from '../documents/document.service';
import { FolderUploadComponent, hasAllowedExtension } from './folder-upload.component';

const document: DocumentResponse = {
  id: 10,
  title: 'contrato.pdf',
  folderId: 7,
  currentVersion: 1,
  status: 'DRAFT',
  createdAt: '2026-11-26T10:00:00Z',
};

function fileOf(name: string, size = 12): File {
  const file = new File(['contenido'], name, { type: 'application/pdf' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('validación local de archivos', () => {
  it('acepta solo las extensiones permitidas, sin importar mayúsculas', () => {
    for (const extension of ALLOWED_FILE_EXTENSIONS) {
      expect(hasAllowedExtension(`documento${extension}`)).toBe(true);
    }
    expect(hasAllowedExtension('DOCUMENTO.PDF')).toBe(true);
    expect(hasAllowedExtension('virus.exe')).toBe(false);
    expect(hasAllowedExtension('sin_extension')).toBe(false);
    expect(hasAllowedExtension('reescrito.pdf.exe')).toBe(false);
  });

  it('usa exactamente 20 MB como límite', () => {
    expect(MAX_FILE_SIZE_BYTES).toBe(20 * 1024 * 1024);
  });
});

describe('FolderUploadComponent', () => {
  let uploads: Subject<HttpEvent<DocumentResponse[]>>;
  let upload: ReturnType<typeof vi.fn>;
  let fixture: ReturnType<typeof TestBed.createComponent<FolderUploadComponent>>;
  let component: FolderUploadComponent;

  async function configure(folderId: number | null = 7): Promise<void> {
    uploads = new Subject<HttpEvent<DocumentResponse[]>>();
    upload = vi.fn(() => uploads.asObservable());

    await TestBed.configureTestingModule({
      imports: [FolderUploadComponent],
      providers: [
        provideNoopAnimations(),
        { provide: DocumentService, useValue: { upload } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FolderUploadComponent);
    component = fixture.componentInstance;
    component.folderId = folderId;
    fixture.detectChanges();
  }

  it('rechaza extensiones no permitidas antes de llamar al backend', async () => {
    await configure();

    component.selectFiles([fileOf('virus.exe')]);

    expect(component.files()).toEqual([]);
    expect(component.errorMessage()).toBe(
      'Solo se permiten archivos .pdf, .docx o .xlsx.',
    );
    expect(upload).not.toHaveBeenCalled();
  });

  it('rechaza archivos de más de 20 MB antes de llamar al backend', async () => {
    await configure();

    component.selectFiles([fileOf('grande.pdf', 20 * 1024 * 1024 + 1)]);

    expect(component.files()).toEqual([]);
    expect(component.errorMessage()).toContain('20 MB');
    expect(upload).not.toHaveBeenCalled();
  });

  it('acepta un archivo de exactamente 20 MB', async () => {
    await configure();
    const file = fileOf('limite.pdf', MAX_FILE_SIZE_BYTES);

    component.selectFiles([file]);

    expect(component.files()).toEqual([file]);
    expect(component.errorMessage()).toBeNull();
    expect(upload).not.toHaveBeenCalled();
  });

  it('acepta archivos válidos, muestra el progreso y lo oculta al terminar', async () => {
    await configure();
    const file = fileOf('contrato.pdf');
    let reloads = 0;
    component.uploaded.subscribe(() => reloads++);

    component.selectFiles([file]);
    component.upload();

    expect(upload).toHaveBeenCalledWith(7, [file]);
    uploads.next({ type: HttpEventType.UploadProgress, loaded: 50, total: 100 });
    fixture.detectChanges();
    expect(component.progress()).toBe(50);
    expect(
      fixture.nativeElement.querySelector('mat-progress-bar'),
    ).not.toBeNull();

    uploads.next(
      new HttpResponse<DocumentResponse[]>({ status: 201, body: [document] }),
    );
    fixture.detectChanges();

    expect(component.progress()).toBeNull();
    expect(component.uploading()).toBe(false);
    expect(component.files()).toEqual([]);
    expect(reloads).toBe(1);
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeNull();
  });

  it('muestra el error 413 del backend y permite reintentar', async () => {
    await configure();
    component.selectFiles([fileOf('grande.pdf')]);
    component.upload();

    uploads.error(
      new HttpErrorResponse({
        status: 413,
        error: { code: 'FILE_TOO_LARGE', detail: 'Archivo demasiado grande' },
      }),
    );

    expect(component.errorMessage()).toContain('20 MB');
    expect(component.uploading()).toBe(false);
    expect(component.progress()).toBeNull();
  });

  it('no permite subir desde la raíz', async () => {
    await configure(null);
    component.selectFiles([fileOf('contrato.pdf')]);

    component.upload();

    expect(upload).not.toHaveBeenCalled();
  });
});
