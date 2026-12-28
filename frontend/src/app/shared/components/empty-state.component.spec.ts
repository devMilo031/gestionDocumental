import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EmptyStateComponent } from './empty-state.component';

@Component({
  imports: [EmptyStateComponent],
  template: `
    <app-empty-state icon="task_alt" title="¡Todo al día!" text="No hay pendientes.">
      <button type="button" class="next-action">Actualizar</button>
    </app-empty-state>
  `,
})
class HostComponent {}

describe('EmptyStateComponent', () => {
  it('muestra icono, título, texto y la acción proyectada', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.gd-empty-icon')?.textContent?.trim()).toBe('task_alt');
    expect(element.querySelector('.gd-empty-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('.gd-empty-title')?.textContent?.trim()).toBe('¡Todo al día!');
    expect(element.querySelector('.gd-empty-text')?.textContent?.trim()).toBe('No hay pendientes.');
    expect(element.querySelector('.next-action')).not.toBeNull();
  });

  it('omite el texto secundario cuando no se indica', () => {
    const fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 'Sin resultados');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.gd-empty-text')).toBeNull();
    expect(element.querySelector('.gd-empty-icon')?.textContent?.trim()).toBe('inbox');
  });
});
