import {
  AUDIT_ACTION_LABELS,
  AuditEntryResponse,
} from '../documents/document.model';

/** Respuesta de `GET /api/audit` (HU-05). */
export interface AuditPageResponse {
  content: AuditEntryResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Filtros opcionales de la auditoría global; las fechas viajan como instante ISO. */
export interface AuditFilters {
  userId?: number | null;
  actionType?: string | null;
  from?: string | null;
  to?: string | null;
}

export const AUDIT_ACTION_TYPES = [
  'UPLOAD',
  'NEW_VERSION',
  'COMMENT',
  'SENT_TO_REVIEW',
  'APPROVED',
  'REJECTED',
  'DELETED',
] as const;

export type AuditActionType = (typeof AUDIT_ACTION_TYPES)[number];

export const AUDIT_ACTION_ICONS: Record<AuditActionType, string> = {
  UPLOAD: 'upload_file',
  NEW_VERSION: 'upgrade',
  COMMENT: 'chat_bubble_outline',
  SENT_TO_REVIEW: 'send',
  APPROVED: 'check_circle',
  REJECTED: 'undo',
  DELETED: 'delete',
};

export function auditActionLabel(actionType: string): string {
  return AUDIT_ACTION_LABELS[actionType] ?? actionType;
}

export function auditActionIcon(actionType: string): string {
  return AUDIT_ACTION_ICONS[actionType as AuditActionType] ?? 'history';
}

/** Detalle legible del `metadata`: primero el comentario y después el archivo. */
export function auditDetail(entry: AuditEntryResponse): string | null {
  const metadata = entry.metadata ?? {};
  for (const key of ['comment_text', 'comment', 'note']) {
    const value = metadata[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }
  }
  for (const key of ['original_filename', 'filename']) {
    const value = metadata[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return `Archivo: ${value}`;
    }
  }
  const reviewer = metadata['reviewerName'];
  if (typeof reviewer === 'string' && reviewer.trim().length > 0) {
    return `Revisor: ${reviewer}`;
  }
  return null;
}

/** Normaliza el valor de un input `datetime-local` a un instante ISO en UTC. */
export function auditInstant(value: string): string | null {
  if (!value) {
    return null;
  }
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00Z` : value;
}
