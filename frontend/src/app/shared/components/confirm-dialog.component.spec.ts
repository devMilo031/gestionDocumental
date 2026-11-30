import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from './confirm-dialog.component';
import { ErrorAlertComponent } from './error-alert.component';

describe('Componentes compartidos de confirmación y error', () => {
  it('cierra con true al confirmar y con false al cancelar', async () => {
    const data: ConfirmDialogData = {
      title: 'Eliminar documento',
      message:
        'El documento se marcará como eliminado; su historial seguirá disponible',
      confirmLabel: 'Eliminar',
      destructive: true,
    };
    const close = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(data.message);
    expect(fixture.nativeElement.textContent).toContain('Eliminar');

    fixture.componentInstance.confirm();
    expect(close).toHaveBeenCalledWith(true);

    fixture.componentInstance.cancel();
    expect(close).toHaveBeenCalledWith(false);
  });

  it('muestra el mensaje de error solo cuando existe', async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorAlertComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(ErrorAlertComponent);
    fixture.componentRef.setInput('message', 'El documento no existe');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'El documento no existe',
    );

    fixture.componentRef.setInput('message', null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
