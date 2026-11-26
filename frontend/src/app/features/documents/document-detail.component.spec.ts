import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { DocumentDetailComponent } from './document-detail.component';

describe('DocumentDetailComponent (esqueleto)', () => {
  it('muestra el id de ruta y el aviso de fase posterior', async () => {
    await TestBed.configureTestingModule({
      imports: [DocumentDetailComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '42' }) } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DocumentDetailComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.documentId).toBe('42');
    expect(fixture.nativeElement.textContent).toContain('Identificador de ruta: 42');
    expect(fixture.nativeElement.textContent).toContain(
      'Disponible en fases posteriores.',
    );
  });
});
