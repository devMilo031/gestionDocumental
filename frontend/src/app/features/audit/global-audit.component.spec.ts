import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { PageEvent } from '@angular/material/paginator';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuditEntryResponse } from '../documents/document.model';
import { AuditPageResponse } from './audit.model';
import { GlobalAuditComponent } from './global-audit.component';
import { AuditService } from './audit.service';

const entry: AuditEntryResponse = {
  id: 30,
  documentId: 17,
  documentTitle: 'contrato.pdf',
  userName: 'Ana',
  userRole: 'ROLE_APPROVER',
  actionType: 'APPROVED',
  documentVersion: 2,
  metadata: { comment_text: 'Revisado' },
  occurredAt: '2026-11-27T10:00:00Z',
};

const page: AuditPageResponse = {
  content: [entry],
  page: 0,
  size: 20,
  totalElements: 1,
  totalPages: 1,
};

describe('GlobalAuditComponent (HU-05)', () => {
  let global: ReturnType<typeof vi.fn>;
  let fixture: ReturnType<typeof TestBed.createComponent<GlobalAuditComponent>>;
  let component: GlobalAuditComponent;

  async function configure(response: unknown = page): Promise<void> {
    TestBed.resetTestingModule();
    global = vi.fn(() =>
      response instanceof HttpErrorResponse
        ? throwError(() => response)
        : of(response),
    );

    await TestBed.configureTestingModule({
      imports: [GlobalAuditComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: AuditService, useValue: { global, timeline: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalAuditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('carga la primera página y muestra usuario, rol, acción y detalle', async () => {
    await configure();

    expect(global).toHaveBeenCalledWith({}, 0, 20);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Auditoría global');
    expect(text).toContain('1 registro ·');
    expect(text).toContain('Ana');
    expect(text).toContain('Revisión y Aprobación');
    expect(text).toContain('Aprobado');
    expect(text).toContain('contrato.pdf');
    expect(text).toContain('v2');
    expect(text).toContain('Revisado');
    expect(text).toContain('UTC');
  });

  it('aplica filtros con fechas ISO y reinicia la paginación', async () => {
    await configure();
    global.mockClear();

    component.filters.setValue({
      userId: 4,
      actionType: 'DELETED',
      from: '2026-11-01T00:00',
      to: '2026-11-30T23:59',
    });
    component.applyFilters();

    expect(global).toHaveBeenCalledWith(
      {
        userId: 4,
        actionType: 'DELETED',
        from: '2026-11-01T00:00:00Z',
        to: '2026-11-30T23:59:00Z',
      },
      0,
      20,
    );
  });

  it('rechaza un rango de fechas invertido sin consultar', async () => {
    await configure();
    global.mockClear();

    component.filters.patchValue({
      from: '2026-11-30T00:00',
      to: '2026-11-01T00:00',
    });
    component.applyFilters();

    expect(component.rangeError()).toContain('no puede ser posterior');
    expect(global).not.toHaveBeenCalled();
  });

  it('cambia de página y tamaño', async () => {
    await configure();
    global.mockClear();

    component.onPage({
      pageIndex: 2,
      pageSize: 10,
      previousPageIndex: 1,
      length: 100,
    } as PageEvent);

    expect(global).toHaveBeenCalledWith({}, 2, 10);
  });

  it('conserva los filtros al paginar', async () => {
    await configure();
    component.filters.setValue({
      userId: 4,
      actionType: 'DELETED',
      from: '2026-11-01T00:00',
      to: '2026-11-30T23:59',
    });
    component.applyFilters();
    global.mockClear();

    component.onPage({
      pageIndex: 1,
      pageSize: 10,
      previousPageIndex: 0,
      length: 100,
    } as PageEvent);

    expect(global).toHaveBeenCalledWith(
      {
        userId: 4,
        actionType: 'DELETED',
        from: '2026-11-01T00:00:00Z',
        to: '2026-11-30T23:59:00Z',
      },
      1,
      10,
    );
  });

  it('muestra el estado vacío y el detail del error', async () => {
    await configure({ ...page, content: [], totalElements: 0 });
    expect(fixture.nativeElement.textContent).toContain('Aún no hay registros');

    component.filters.patchValue({ actionType: 'DELETED' });
    component.applyFilters();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'No hay registros que coincidan con los filtros.',
    );

    await configure(
      new HttpErrorResponse({
        status: 400,
        error: { detail: 'Tipo de acción no válido' },
      }),
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Tipo de acción no válido',
    );
    expect(fixture.nativeElement.querySelector('app-empty-state')).toBeNull();
  });

  it('muestra el paginador en español', async () => {
    await configure({ ...page, totalElements: 45, totalPages: 3 });

    const paginator = fixture.nativeElement.querySelector('mat-paginator');
    expect(paginator.textContent).toContain('Registros por página:');
    expect(paginator.textContent).toContain('1 – 20 de 45');
  });
});
