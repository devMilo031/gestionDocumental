import {
  HttpClient,
  HttpEvent,
  HttpParams,
} from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  AuditEntryResponse,
  DocumentDetailResponse,
  DocumentResponse,
  DocumentVersionResponse,
  DownloadUrlResponse,
  SendToReviewRequest,
} from './document.model';

/** Cliente de documentos: consulta, carga con progreso y descarga (HU-06). */
@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly http = inject(HttpClient);

  getById(id: number): Observable<DocumentDetailResponse> {
    return this.http.get<DocumentDetailResponse>(`/api/documents/${id}`);
  }

  versions(id: number): Observable<DocumentVersionResponse[]> {
    return this.http.get<DocumentVersionResponse[]>(`/api/documents/${id}/versions`);
  }

  audit(id: number): Observable<AuditEntryResponse[]> {
    return this.http.get<AuditEntryResponse[]>(`/api/documents/${id}/audit`);
  }

  /** Borrado lógico: el backend responde 204 sin cuerpo (HU-05). */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/documents/${id}`);
  }

  /** Abre en una pestaña nueva la URL presignada devuelta por el backend. */
  download(id: number, version?: number): Observable<string> {
    const params =
      version === undefined
        ? undefined
        : new HttpParams().set('version', String(version));
    return this.http
      .get<DownloadUrlResponse>(`/api/documents/${id}/download`, { params })
      .pipe(
        map((response) => {
          window.open(response.url, '_blank', 'noopener,noreferrer');
          return response.url;
        }),
      );
  }

  /** Subida múltiple con `folderId` y archivos en el campo `files[]`. */
  upload(folderId: number, files: File[]): Observable<HttpEvent<DocumentResponse[]>> {
    const body = new FormData();
    body.append('folderId', String(folderId));
    for (const file of files) {
      body.append('files[]', file, file.name);
    }
    return this.http.post<DocumentResponse[]>('/api/documents', body, {
      observe: 'events',
      reportProgress: true,
    });
  }

  /** Envía el documento a revisión con un revisor activo (HU-03). */
  sendToReview(id: number, request: SendToReviewRequest): Observable<DocumentResponse> {
    return this.http.post<DocumentResponse>(
      `/api/documents/${id}/send-to-review`,
      request,
    );
  }

  /** Sube una nueva versión tras una devolución, en el campo `file` (HU-03). */
  uploadNewVersion(id: number, file: File): Observable<HttpEvent<DocumentVersionResponse>> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<DocumentVersionResponse>(
      `/api/documents/${id}/versions`,
      body,
      { observe: 'events', reportProgress: true },
    );
  }
}
