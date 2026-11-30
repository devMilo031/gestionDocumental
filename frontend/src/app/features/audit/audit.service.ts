import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuditEntryResponse } from '../documents/document.model';
import { AuditFilters, AuditPageResponse } from './audit.model';

/** Consultas de trazabilidad: timeline por documento y auditoría global (HU-05). */
@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);

  /** Funciona también para documentos eliminados: el backend consulta por id sin filtro. */
  timeline(documentId: number): Observable<AuditEntryResponse[]> {
    return this.http.get<AuditEntryResponse[]>(`/api/documents/${documentId}/audit`);
  }

  global(filters: AuditFilters, page: number, size: number): Observable<AuditPageResponse> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (filters.userId !== null && filters.userId !== undefined) {
      params = params.set('userId', String(filters.userId));
    }
    if (filters.actionType) {
      params = params.set('actionType', filters.actionType);
    }
    if (filters.from) {
      params = params.set('from', filters.from);
    }
    if (filters.to) {
      params = params.set('to', filters.to);
    }
    return this.http.get<AuditPageResponse>('/api/audit', { params });
  }
}
