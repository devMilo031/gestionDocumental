import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuditTimelineComponent } from './audit-timeline.component';

describe('AuditTimelineComponent (esqueleto)', () => {
  it('muestra el id de ruta y el aviso de fase posterior', async () => {
    await TestBed.configureTestingModule({
      imports: [AuditTimelineComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '17' }) } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AuditTimelineComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.documentId).toBe('17');
    expect(fixture.nativeElement.textContent).toContain('Identificador de ruta: 17');
    expect(fixture.nativeElement.textContent).toContain(
      'Disponible en fases posteriores.',
    );
  });
});
