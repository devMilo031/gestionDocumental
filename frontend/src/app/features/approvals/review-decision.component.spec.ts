import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { DocumentResponse } from '../documents/document.model';
import { DocumentService } from '../documents/document.service';
import { ApprovalService } from './approval.service';
import {
  ReviewDecisionComponent,
  ReviewDecisionDialogData,
} from './review-decision.component';

const document: DocumentResponse = {
  id: 18,
  title: 'contrato.pdf',
  folderId: 21,
  currentVersion: 2,
  status: 'IN_REVIEW',
  createdAt: '2026-11-26T10:00:00Z',
};

const data: ReviewDecisionDialogData = { document };

const approved: DocumentResponse = { ...document, status: 'APPROVED' };
const returned: DocumentResponse = { ...document, status: 'CHANGES_REQUESTED' };

describe('ReviewDecisionComponent (HU-04)', () => {
  let approve: ReturnType<typeof vi.fn>;
  let returnForChanges: ReturnType<typeof vi.fn>;
  let download: ReturnType<typeof vi.fn>;
  let close: ReturnType<typeof vi.fn>;

  function configure(overrides: Partial<ApprovalService> = {}): void {
    TestBed.resetTestingModule();
    approve = vi.fn(() => of(approved));
    returnForChanges = vi.fn(() => of(returned));
    download = vi.fn(() => of('https://s3.local/contrato'));
    close = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
        {
          provide: ApprovalService,
          useValue: { approve, returnForChanges, ...overrides },
        },
        { provide: DocumentService, useValue: { download } },
      ],
    });
  }

  function setup(
    overrides: Partial<ApprovalService> = {},
  ): ReviewDecisionComponent {
    configure(overrides);
    return TestBed.runInInjectionContext(() => new ReviewDecisionComponent());
  }

  it('aprueba sin comentario y notifica el cierre', () => {
    const dialog = setup();

    dialog.approve();

    expect(approve).toHaveBeenCalledWith(18, '');
    expect(close).toHaveBeenCalledWith('APPROVED');
  });

  it('aprueba con comentario opcional', () => {
    const dialog = setup();
    dialog.form.controls.comment.setValue('  Todo correcto  ');

    dialog.approve();

    expect(approve).toHaveBeenCalledWith(18, '  Todo correcto  ');
    expect(close).toHaveBeenCalledWith('APPROVED');
  });

  it('exige el motivo antes de devolver y lo muestra en pantalla', async () => {
    configure();
    const fixture = TestBed.createComponent(ReviewDecisionComponent);

    fixture.componentInstance.returnForChanges();
    fixture.detectChanges();

    expect(fixture.componentInstance.commentRequired()).toBe(true);
    expect(returnForChanges).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      'El motivo de la devolución es obligatorio',
    );
  });

  it('rechaza un comentario de solo espacios al devolver', () => {
    const dialog = setup();
    dialog.form.controls.comment.setValue('   ');

    dialog.returnForChanges();

    expect(dialog.commentRequired()).toBe(true);
    expect(returnForChanges).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });

  it('devuelve con comentario y cierra con RETURNED', () => {
    const dialog = setup();
    dialog.form.controls.comment.setValue('Falta la cláusula 3');

    dialog.returnForChanges();

    expect(returnForChanges).toHaveBeenCalledWith(18, 'Falta la cláusula 3');
    expect(close).toHaveBeenCalledWith('RETURNED');
  });

  it('bloquea comentarios de más de 2000 caracteres', () => {
    const dialog = setup();
    dialog.form.controls.comment.setValue('a'.repeat(2001));

    dialog.approve();
    dialog.returnForChanges();

    expect(dialog.form.invalid).toBe(true);
    expect(approve).not.toHaveBeenCalled();
    expect(returnForChanges).not.toHaveBeenCalled();
  });

  it('abre la versión actual para previsualizar', () => {
    const dialog = setup();

    dialog.download();

    expect(download).toHaveBeenCalledWith(18, 2);
  });

  it('muestra el detalle del error sin cerrar', () => {
    const fail = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: {
              code: 'REVIEWER_NOT_ASSIGNED',
              detail: 'El documento está asignado a otro revisor',
            },
          }),
      );
    const dialog = setup({ approve: vi.fn(fail) });

    dialog.approve();

    expect(dialog.errorMessage()).toBe(
      'El documento está asignado a otro revisor',
    );
    expect(dialog.saving()).toBe(false);
    expect(close).not.toHaveBeenCalled();
  });
});
