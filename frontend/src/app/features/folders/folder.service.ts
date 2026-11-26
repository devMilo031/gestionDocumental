import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DocumentResponse } from '../documents/document.model';
import {
  FolderBreadcrumb,
  FolderNodeResponse,
  FolderResponse,
} from './folder.model';

/** Cliente de los endpoints de carpetas (HU-06). */
@Injectable({ providedIn: 'root' })
export class FolderService {
  private readonly http = inject(HttpClient);

  tree(): Observable<FolderNodeResponse[]> {
    return this.http.get<FolderNodeResponse[]>('/api/folders/tree');
  }

  breadcrumbs(id: number): Observable<FolderBreadcrumb[]> {
    return this.http.get<FolderBreadcrumb[]>(`/api/folders/${id}/breadcrumbs`);
  }

  create(name: string, parentId: number | null): Observable<FolderResponse> {
    return this.http.post<FolderResponse>('/api/folders', { name, parentId });
  }

  documents(id: number): Observable<DocumentResponse[]> {
    return this.http.get<DocumentResponse[]>(`/api/folders/${id}/documents`);
  }
}
