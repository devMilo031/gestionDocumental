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

/** Detalle del documento con el archivo de la versión vigente (HU-03). */
export interface DocumentDetailResponse extends DocumentResponse {
  assignedReviewerId: number | null;
  currentVersionFile: DocumentVersionResponse;
}

/** Cuerpo de `POST /api/documents/{id}/send-to-review` (HU-03). */
export interface SendToReviewRequest {
  reviewerId: number;
  note?: string;
}

/** Cuerpo de aprobación/devolución; el comentario es obligatorio al devolver (HU-04). */
export interface DecisionRequest {
  comment?: string | null;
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
  /** Título del documento; sigue disponible aunque el documento esté eliminado. */
  documentTitle?: string | null;
  userName: string;
  userRole: string;
  actionType: string;
  documentVersion: number;
  metadata: Record<string, unknown>;
  occurredAt: string;
}

/** Etiquetas de negocio de la auditoría; `REJECTED` no es un estado del documento. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  UPLOAD: 'Archivo cargado',
  SENT_TO_REVIEW: 'Enviado a revisión',
  APPROVED: 'Aprobado',
  REJECTED: 'Devuelto con cambios',
  COMMENT: 'Comentario',
  NEW_VERSION: 'Nueva versión',
  DELETED: 'Eliminado',
};

export interface DownloadUrlResponse {
  url: string;
}

/** Mismos valores que la configuración `file.*` del backend. */
export const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.docx', '.xlsx'] as const;
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
