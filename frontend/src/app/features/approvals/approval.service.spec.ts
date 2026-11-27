import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DocumentResponse } from '../documents/document.model';
import { ApprovalService } from './approval.service';

const pending: DocumentResponse = {
  id: 18,
  title: 'contrato.pdf',
  folderId: 21,
  currentVersion: 1,
  status: 'IN_REVIEW',
  createdAt: '2026-11-26T10:00:00Z',
};

describe('ApprovalService', () => {
  let service: ApprovalService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApprovalService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('consulta la bandeja del revisor asignado', () => {
    service.queue().subscribe((queue) => expect(queue).toEqual([pending]));

    const request = httpMock.expectOne('/api/documents/review-queue');
    expect(request.request.method).toBe('GET');
    request.flush([pending]);
  });

  it('aprueba con comentario opcional', () => {
    service.approve(18).subscribe((response) => expect(response.status).toBe('APPROVED'));

    const request = httpMock.expectOne('/api/documents/18/approve');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ comment: null });
    request.flush({ ...pending, status: 'APPROVED' });
  });

  it('devuelve con el comentario recortado', () => {
    service
      .returnForChanges(18, '  Falta la cláusula 3  ')
      .subscribe((response) =>
        expect(response.status).toBe('CHANGES_REQUESTED'),
      );

    const request = httpMock.expectOne('/api/documents/18/return');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ comment: 'Falta la cláusula 3' });
    request.flush({ ...pending, status: 'CHANGES_REQUESTED' });
  });
});
