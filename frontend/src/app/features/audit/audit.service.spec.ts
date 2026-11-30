import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuditPageResponse } from './audit.model';
import { AuditService } from './audit.service';

describe('AuditService (HU-05)', () => {
  let service: AuditService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuditService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('consulta el timeline por documento (incluye eliminados)', () => {
    service.timeline(17).subscribe((entries) => expect(entries).toEqual([]));
    const request = httpMock.expectOne('/api/documents/17/audit');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('envía filtros y paginación a la auditoría global', () => {
    const page: AuditPageResponse = {
      content: [],
      page: 1,
      size: 10,
      totalElements: 0,
      totalPages: 0,
    };
    service
      .global(
        {
          userId: 4,
          actionType: 'DELETED',
          from: '2026-11-01T00:00:00Z',
          to: '2026-11-30T23:59:00Z',
        },
        1,
        10,
      )
      .subscribe((result) => expect(result).toEqual(page));

    const request = httpMock.expectOne(
      (candidate) => candidate.url === '/api/audit',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('userId')).toBe('4');
    expect(request.request.params.get('actionType')).toBe('DELETED');
    expect(request.request.params.get('from')).toBe('2026-11-01T00:00:00Z');
    expect(request.request.params.get('to')).toBe('2026-11-30T23:59:00Z');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('10');
    request.flush(page);
  });

  it('omite los filtros vacíos', () => {
    service.global({}, 0, 20).subscribe();
    const request = httpMock.expectOne(
      (candidate) => candidate.url === '/api/audit',
    );
    expect(request.request.params.keys()).toEqual(['page', 'size']);
    request.flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });
  });
});
