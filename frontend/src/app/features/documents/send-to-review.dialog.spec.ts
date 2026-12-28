import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { UserSummary } from '../../core/models/user.model';
import { UserService } from '../admin/user.service';
import { DocumentResponse } from './document.model';
import { DocumentService } from './document.service';
import { SendToReviewDialog, SendToReviewDialogData } from './send-to-review.dialog';

const reviewers: UserSummary[] = [
  {
    id: 11,
    fullName: 'Revisor inactivo',
    email: 'inactivo@example.com',
    role: 'ROLE_APPROVER',
  },
  {
    id: 12,
    fullName: 'Ana Aprobadora',
    email: 'ana@example.com',
    role: 'ROLE_APPROVER',
  },
  {
    id: 13,
    fullName: 'Cargador',
    email: 'carga@example.com',
    role: 'ROLE_UPLOADER',
  },
];

const data: SendToReviewDialogData = {
  documentId: 4,
  title: 'contrato.pdf',
};

const updated: DocumentResponse = {
  id: 4,
  title: 'contrato.pdf',
  folderId: 3,
  currentVersion: 1,
  status: 'IN_REVIEW',
  createdAt: '2026-11-26T10:00:00Z',
};

describe('SendToReviewDialog', () => {
  let listReviewers: ReturnType<typeof vi.fn>;
  let sendToReview: ReturnType<typeof vi.fn>;
  let close: ReturnType<typeof vi.fn>;

  function setup(
    available: Array<UserSummary & { active?: boolean }> = reviewers,
    overrides: Partial<DocumentService> = {},
  ): SendToReviewDialog {
    listReviewers = vi.fn(() => of(available));
    sendToReview = vi.fn(() => of(updated));
    close = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
        { provide: UserService, useValue: { listReviewers } },
        { provide: DocumentService, useValue: { sendToReview, ...overrides } },
      ],
    });

    const dialog = TestBed.runInInjectionContext(() => new SendToReviewDialog());
    dialog.ngOnInit();
    return dialog;
  }

  it('carga solo revisores activos con rol ROLE_APPROVER', () => {
    const dialog = setup([
      { ...reviewers[0], active: false },
      { ...reviewers[1], active: true },
      reviewers[2],
    ]);

    expect(dialog.reviewers().map((reviewer) => reviewer.id)).toEqual([12]);
    expect(dialog.noReviewers()).toBe(false);
    expect(dialog.loading()).toBe(false);
  });

  it('muestra la alerta y deshabilita el envío cuando no hay revisores', async () => {
    await TestBed.configureTestingModule({
      imports: [SendToReviewDialog],
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        {
          provide: UserService,
          useValue: { listReviewers: () => of([]) },
        },
        { provide: DocumentService, useValue: { sendToReview: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SendToReviewDialog);
    fixture.detectChanges();

    expect(fixture.componentInstance.noReviewers()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'No hay revisores disponibles',
    );
    const confirm = (
      Array.from(
        fixture.nativeElement.querySelectorAll('button'),
      ) as HTMLButtonElement[]
    ).find((button) => button.textContent?.includes('Enviar a revisión'));
    expect(confirm).toBeDefined();
    expect(confirm?.disabled).toBe(true);
  });

  it('limita la nota a 500 caracteres y no envía un formulario inválido', () => {
    const dialog = setup();
    dialog.form.controls.note.setValue('a'.repeat(501));
    dialog.form.controls.reviewerId.setValue(12);

    dialog.submit();

    expect(dialog.form.invalid).toBe(true);
    expect(dialog.noteError()).toBe(
      'La nota no puede superar los 500 caracteres.',
    );
    expect(sendToReview).not.toHaveBeenCalled();
  });

  it('envía revisor y nota recortada, y cierra con el documento actualizado', () => {
    const dialog = setup();
    dialog.form.controls.reviewerId.setValue(12);
    dialog.form.controls.note.setValue('  Revisar cláusula 3  ');

    dialog.submit();

    expect(sendToReview).toHaveBeenCalledWith(4, {
      reviewerId: 12,
      note: 'Revisar cláusula 3',
    });
    expect(close).toHaveBeenCalledWith(updated);
  });

  it('omite la nota cuando está vacía', () => {
    const dialog = setup();
    dialog.form.controls.reviewerId.setValue(12);

    dialog.submit();

    expect(sendToReview).toHaveBeenCalledWith(4, { reviewerId: 12 });
  });

  it('muestra el detalle del error sin cerrar el diálogo', () => {
    const fail = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              code: 'REVIEWER_NOT_AVAILABLE',
              detail: 'No hay revisores disponibles',
            },
          }),
      );
    const dialog = setup(reviewers, { sendToReview: vi.fn(fail) });
    dialog.form.controls.reviewerId.setValue(12);

    dialog.submit();

    expect(dialog.errorMessage()).toBe('No hay revisores disponibles');
    expect(dialog.saving()).toBe(false);
    expect(close).not.toHaveBeenCalled();
  });
});
