import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DecisionRequest, DocumentResponse } from '../documents/document.model';

/** Bandeja y decisiones del revisor asignado (HU-04). */
@Injectable({ providedIn: 'root' })
export class ApprovalService {
  private readonly http = inject(HttpClient);

  /** Solo documentos `IN_REVIEW` asignados al revisor actual. */
  queue(): Observable<DocumentResponse[]> {
    return this.http.get<DocumentResponse[]>('/api/documents/review-queue');
  }

  approve(id: number, comment?: string): Observable<DocumentResponse> {
    const body: DecisionRequest = { comment: comment?.trim() || null };
    return this.http.post<DocumentResponse>(
      `/api/documents/${id}/approve`,
      body,
    );
  }

  returnForChanges(id: number, comment: string): Observable<DocumentResponse> {
    const body: DecisionRequest = { comment: comment.trim() };
    return this.http.post<DocumentResponse>(
      `/api/documents/${id}/return`,
      body,
    );
  }
}
