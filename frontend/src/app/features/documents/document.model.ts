/** DTOs de documentos y configuración de carga (HU-06). */

export type DocumentStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'CHANGES_REQUESTED';

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  DRAFT: 'Borrador',
  IN_REVIEW: 'En revisión',
  APPROVED: 'Aprobado',
  CHANGES_REQUESTED: 'Cambios solicitados',
};

export interface DocumentResponse {
  id: number;
  title: string;
  folderId: number;
  currentVersion: number;
  status: DocumentStatus;
  createdAt: string;
}

/** Detalle con el archivo de la versión actual; se ampliará en Fase 3. */
export interface DocumentDetailResponse extends DocumentResponse {
  currentVersionFile: DocumentVersionResponse;
}

export interface DocumentVersionResponse {
  id: number;
  versionNumber: number;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  checksumSha256: string;
  createdAt: string;
}

export interface AuditEntryResponse {
  id: number;
  documentId: number;
  userName: string;
  userRole: string;
  actionType: string;
  documentVersion: number;
  metadata: Record<string, unknown>;
  occurredAt: string;
}

export interface DownloadUrlResponse {
  url: string;
}

/** Mismos valores que la configuración `file.*` del backend. */
export const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.docx', '.xlsx'] as const;
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
