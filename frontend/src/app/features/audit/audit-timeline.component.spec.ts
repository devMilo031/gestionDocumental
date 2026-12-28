import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuditEntryResponse } from '../documents/document.model';
import { AuditTimelineComponent } from './audit-timeline.component';
import { AuditService } from './audit.service';

const entry = (
  id: number,
  actionType: string,
  occurredAt: string,
  metadata: Record<string, unknown> = {},
): AuditEntryResponse => ({
  id,
  documentId: 17,
  documentTitle: 'contrato-v2.pdf',
  userName: 'Ana',
  userRole: 'ROLE_UPLOADER',
  actionType,
  documentVersion: 2,
  metadata,
  occurredAt,
});

/** Los eventos llegan descendentes del backend; el componente también los ordena. */
const entries: AuditEntryResponse[] = [
  entry(33, 'APPROVED', '2026-11-27T10:00:00Z', { comment_text: 'Conforme' }),
  entry(32, 'NEW_VERSION', '2026-11-26T12:00:00Z', {
    original_filename: 'contrato-v2.pdf',
  }),
  entry(31, 'UPLOAD', '2026-11-26T10:00:00Z'),
];

describe('AuditTimelineComponent (HU-05)', () => {
  let timeline: ReturnType<typeof vi.fn>;

  async function configure(options: { id?: string; results?: AuditEntryResponse[]; error?: unknown } = {}) {
    TestBed.resetTestingModule();
    timeline = vi.fn(() =>
      options.error
        ? throwError(() => options.error)
        : of(options.results ?? entries),
    );

    await TestBed.configureTestingModule({
      imports: [AuditTimelineComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: options.id ?? '17' }),
            },
          },
        },
        { provide: AuditService, useValue: { timeline, global: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AuditTimelineComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('carga el historial por id de ruta y lo muestra descendente con detalle', async () => {
    const fixture = await configure();
    const text = fixture.nativeElement.textContent as string;

    expect(timeline).toHaveBeenCalledWith(17);
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(
      'Trazabilidad del documento',
    );
    expect(text).toContain('contrato-v2.pdf');
    expect(text).toContain('Aprobado');
    expect(text).toContain('Conforme');
    expect(text).toContain('Archivo: contrato-v2.pdf');
    expect(text).toContain('Cargue y Organización');
    expect(text).toContain('v2');
    expect(text).toContain('UTC');

    const renderedIds = Array.from(
      fixture.nativeElement.querySelectorAll('.timeline-item'),
    ).length;
    expect(renderedIds).toBe(3);
    expect(text.indexOf('Aprobado') < text.indexOf('Nueva versión')).toBe(true);
  });

  it('usa los eventos del input sin volver a consultar la API', async () => {
    TestBed.resetTestingModule();
    timeline = vi.fn(() => of(entries));
    await TestBed.configureTestingModule({
      imports: [AuditTimelineComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } },
        },
        { provide: AuditService, useValue: { timeline, global: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AuditTimelineComponent);
    fixture.componentRef.setInput('documentId', 17);
    fixture.componentRef.setInput('entries', entries);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(timeline).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('h1')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Aprobado');
  });

  it('muestra el estado vacío y el detail del error de la API', async () => {
    const empty = await configure({ results: [] });
    expect(empty.nativeElement.textContent).toContain(
      'Todavía no hay eventos de auditoría',
    );

    const failed = await configure({
      error: new HttpErrorResponse({
        status: 404,
        error: { detail: 'El documento no existe' },
      }),
    });
    expect(failed.nativeElement.textContent).toContain('El documento no existe');
  });
});
