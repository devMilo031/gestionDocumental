import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from '../models/problem-detail.model';

/** Textos propios para códigos cuyo `detail` del backend no orienta al usuario. */
const FRIENDLY_MESSAGES: Record<string, string> = {
  DOCUMENT_CONFLICT:
    'Alguien modificó este documento mientras lo veías. Recarga para ver la versión actual.',
};

function problemOf(error: unknown): ProblemDetail | null {
  return ((error as HttpErrorResponse | null)?.error as ProblemDetail | null) ?? null;
}

/** 409 por edición simultánea (`@Version` del backend). */
export function isDocumentConflict(error: unknown): boolean {
  return problemOf(error)?.code === 'DOCUMENT_CONFLICT';
}

/** Mensaje para el usuario: texto propio, `detail` del ProblemDetail o el respaldo. */
export function problemMessage(error: unknown, fallback: string): string {
  const problem = problemOf(error);
  return FRIENDLY_MESSAGES[problem?.code ?? ''] ?? problem?.detail ?? fallback;
}
