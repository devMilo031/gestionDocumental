import { HttpErrorResponse } from '@angular/common/http';
import { isDocumentConflict, problemMessage } from './problem-message';

const errorWith = (error: unknown) => new HttpErrorResponse({ status: 409, error });

describe('problemMessage', () => {
  it('traduce el conflicto de edición simultánea', () => {
    const error = errorWith({ code: 'DOCUMENT_CONFLICT', detail: 'Texto técnico' });

    expect(problemMessage(error, 'Respaldo')).toContain('Recarga para ver la versión actual');
    expect(isDocumentConflict(error)).toBe(true);
  });

  it('usa el detail del backend o el respaldo', () => {
    const locked = errorWith({ code: 'DOCUMENT_LOCKED', detail: 'Bloqueado' });

    expect(problemMessage(locked, 'Respaldo')).toBe('Bloqueado');
    expect(isDocumentConflict(locked)).toBe(false);
    expect(problemMessage(errorWith(null), 'Respaldo')).toBe('Respaldo');
    expect(problemMessage(null, 'Respaldo')).toBe('Respaldo');
  });
});
