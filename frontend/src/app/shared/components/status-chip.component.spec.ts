import { TestBed } from '@angular/core/testing';
import { DocumentStatus } from '../../features/documents/document.model';
import { StatusChipComponent } from './status-chip.component';

describe('StatusChipComponent', () => {
  function render(status: DocumentStatus): HTMLElement {
    const fixture = TestBed.createComponent(StatusChipComponent);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it.each([
    ['DRAFT', 'Borrador', 'edit_note'],
    ['IN_REVIEW', 'En revisión', 'hourglass_top'],
    ['APPROVED', 'Aprobado', 'verified'],
    ['CHANGES_REQUESTED', 'Cambios solicitados', 'rate_review'],
  ] as const)('muestra %s con etiqueta, icono y clase de color', (status, label, icon) => {
    const element = render(status);

    expect(element.querySelector('.status-label')?.textContent?.trim()).toBe(label);
    expect(element.querySelector('mat-icon')?.textContent?.trim()).toBe(icon);
    expect(element.querySelector('.status-chip')?.classList).toContain(`status-${status}`);
  });

  it('oculta el icono a los lectores de pantalla', () => {
    const icon = render('APPROVED').querySelector('mat-icon');

    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });
});
