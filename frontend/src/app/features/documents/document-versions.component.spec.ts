import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { DocumentVersionResponse } from './document.model';
import { DocumentService } from './document.service';
import { DocumentVersionsComponent } from './document-versions.component';

const versions: DocumentVersionResponse[] = [
  {
    id: 20,
    versionNumber: 2,
    originalFilename: 'contrato-v2.pdf',
    contentType: 'application/pdf',
    sizeBytes: 2048,
    checksumSha256: 'abcdef1234567890',
    createdAt: '2026-11-26T11:00:00Z',
  },
  {
    id: 19,
    versionNumber: 1,
    originalFilename: 'contrato.pdf',
    contentType: 'application/pdf',
    sizeBytes: 1024,
    checksumSha256: '0123456789abcdef',
    createdAt: '2026-11-26T10:00:00Z',
  },
];

describe('DocumentVersionsComponent', () => {
  let download: ReturnType<typeof vi.fn>;
  let fixture: ReturnType<
    typeof TestBed.createComponent<DocumentVersionsComponent>
  >;

  beforeEach(async () => {
    download = vi.fn(() => of('https://s3.local/contrato'));
    await TestBed.configureTestingModule({
      imports: [DocumentVersionsComponent],
      providers: [
        provideNoopAnimations(),
        { provide: DocumentService, useValue: { download } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentVersionsComponent);
    fixture.componentRef.setInput('documentId', 4);
    fixture.componentRef.setInput('versions', versions);
    fixture.detectChanges();
  });

  it('muestra número, archivo, tamaño, hash y fecha de cada versión', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('v2');
    expect(text).toContain('contrato-v2.pdf');
    expect(text).toContain('2,048');
    expect(text).toContain('abcdef123456');
    expect(text).toContain('v1');
    expect(text).toContain('contrato.pdf');
  });

  it('descarga la versión concreta indicando su número', () => {
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const first = buttons.find((button) =>
      button.getAttribute('aria-label')?.includes('2'),
    );

    first?.click();

    expect(download).toHaveBeenCalledWith(4, 2);
  });

  it('muestra un mensaje cuando no hay versiones', () => {
    fixture.componentRef.setInput('versions', []);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Todavía no hay versiones registradas.',
    );
  });
});
