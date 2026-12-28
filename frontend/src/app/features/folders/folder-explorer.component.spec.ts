import { TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { Role } from '../../core/models/role.model';
import { AuthService } from '../../core/services/auth.service';
import { DocumentResponse } from '../documents/document.model';
import { DocumentService } from '../documents/document.service';
import { FolderExplorerComponent } from './folder-explorer.component';
import { FolderFormDialog } from './folder-form.dialog';
import { FolderNodeResponse, FolderResponse } from './folder.model';
import { FolderService } from './folder.service';

const treeNodes: FolderNodeResponse[] = [
  {
    id: 1,
    name: 'Proyectos',
    parentId: null,
    children: [
      {
        id: 2,
        name: '2026',
        parentId: 1,
        children: [{ id: 3, name: 'Contratos', parentId: 2, children: [] }],
      },
    ],
  },
];

const breadcrumbChain = [
  { id: 1, name: 'Proyectos' },
  { id: 2, name: '2026' },
  { id: 3, name: 'Contratos' },
];

const document: DocumentResponse = {
  id: 10,
  title: 'contrato.pdf',
  folderId: 2,
  currentVersion: 1,
  status: 'DRAFT',
  createdAt: '2026-11-26T10:00:00Z',
};

const created: FolderResponse = {
  id: 4,
  name: 'Nueva',
  parentId: 2,
  path: '/1/2/4/',
  breadcrumbs: [],
};

describe('FolderExplorerComponent', () => {
  let role: WritableSignal<Role | null>;
  let tree: ReturnType<typeof vi.fn>;
  let breadcrumbs: ReturnType<typeof vi.fn>;
  let documents: ReturnType<typeof vi.fn>;
  let download: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let fixture: ReturnType<typeof TestBed.createComponent<FolderExplorerComponent>>;
  let component: FolderExplorerComponent;

  async function configure(initialRole: Role = 'ROLE_UPLOADER'): Promise<void> {
    role = signal<Role | null>(initialRole);
    tree = vi.fn(() => of(treeNodes));
    breadcrumbs = vi.fn(() => of(breadcrumbChain));
    documents = vi.fn((id: number) => of([{ ...document, folderId: id }]));
    download = vi.fn(() => of('https://s3.local/contrato'));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));
    navigate = vi.fn(() => Promise.resolve(true));

    await TestBed.configureTestingModule({
      imports: [FolderExplorerComponent],
      providers: [
        provideNoopAnimations(),
        { provide: FolderService, useValue: { tree, breadcrumbs, documents } },
        { provide: DocumentService, useValue: { download } },
        { provide: MatDialog, useValue: { open } },
        {
          provide: AuthService,
          useValue: {
            hasAnyRole: (allowed: readonly Role[]) => {
              const current = role();
              return current !== null && allowed.includes(current);
            },
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FolderExplorerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function buttonsWith(text: string): HTMLButtonElement[] {
    return (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).filter((button) => button.textContent?.trim() === text);
  }

  function buttonsContaining(text: string): HTMLButtonElement[] {
    return (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).filter((button) => button.textContent?.includes(text));
  }

  it('carga y aplana el árbol al entrar sin pedir documentos en la raíz', async () => {
    await configure();

    expect(tree).toHaveBeenCalledOnce();
    expect(component.flatNodes().map((node) => node.name)).toEqual([
      'Proyectos',
      '2026',
      'Contratos',
    ]);
    expect(fixture.nativeElement.textContent).toContain('Proyectos');
    expect(documents).not.toHaveBeenCalled();
  });

  it('carga breadcrumbs y documentos al entrar en una carpeta y permite volver', async () => {
    await configure();
    component.goToFolder(2, '2026');
    fixture.detectChanges();

    expect(breadcrumbs).toHaveBeenCalledWith(2);
    expect(documents).toHaveBeenCalledWith(2);
    expect(component.breadcrumbItems().map((crumb) => crumb.name)).toEqual([
      'Inicio',
      'Proyectos',
      '2026',
      'Contratos',
    ]);

    buttonsWith('Proyectos')[0].click();
    fixture.detectChanges();

    expect(component.currentFolderId()).toBe(1);
    expect(documents).toHaveBeenLastCalledWith(1);

    buttonsWith('Inicio')[0].click();
    fixture.detectChanges();

    expect(component.currentFolderId()).toBeNull();
    expect(component.documents()).toEqual([]);
  });

  it('oculta alta y subida a APPROVER y las muestra a UPLOADER y ADMIN', async () => {
    await configure('ROLE_APPROVER');

    expect(buttonsContaining('Nueva Carpeta')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('app-folder-upload')).toBeNull();

    role.set('ROLE_UPLOADER');
    fixture.detectChanges();
    expect(buttonsContaining('Nueva Carpeta')).toHaveLength(1);
    expect(
      fixture.nativeElement.querySelector('app-folder-upload'),
    ).not.toBeNull();

    role.set('ROLE_ADMIN');
    fixture.detectChanges();
    expect(buttonsContaining('Nueva Carpeta')).toHaveLength(1);
  });

  it('abre el alta con la carpeta actual y recarga el árbol tras crear', async () => {
    await configure('ROLE_ADMIN');
    component.goToFolder(2, '2026');
    open.mockReturnValue({ afterClosed: () => of(created) });

    component.openCreateDialog();

    expect(open).toHaveBeenCalledWith(FolderFormDialog, {
      data: {
        parentId: 2,
        folders: [
          { id: 1, name: 'Proyectos', depth: 0 },
          { id: 2, name: '2026', depth: 1 },
          { id: 3, name: 'Contratos', depth: 2 },
        ],
      },
      width: '480px',
    });
    expect(tree).toHaveBeenCalledTimes(2);
  });

  it('descarga y abre el detalle del documento con su versión actual', async () => {
    await configure();
    component.goToFolder(2, '2026');
    const doc = component.documents()[0];

    component.downloadDocument(doc);
    component.viewDocument(doc);

    expect(download).toHaveBeenCalledWith(doc.id, doc.currentVersion);
    expect(navigate).toHaveBeenCalledWith(['/documents', doc.id]);
  });

  it('marca la carpeta activa y muestra la fecha relativa del documento', async () => {
    await configure();
    component.goToFolder(2, '2026');
    fixture.detectChanges();

    const active = fixture.nativeElement.querySelectorAll('[aria-current="true"]');
    expect(active).toHaveLength(1);
    expect(active[0].textContent).toContain('2026');
    const time = fixture.nativeElement.querySelector('time') as HTMLTimeElement;
    expect(time.getAttribute('datetime')).toBe(document.createdAt);
    expect(time.textContent).toContain('hace');
  });

  it('muestra barra de carga y después el estado vacío de la carpeta', async () => {
    await configure();
    documents.mockReturnValue(NEVER);
    component.goToFolder(1, 'Proyectos');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).not.toBeNull();

    documents.mockReturnValue(of([]));
    component.goToFolder(2, '2026');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'Esta carpeta aún no tiene documentos',
    );
  });

  it('no presenta un fallo de carga como carpeta vacía', async () => {
    await configure();
    documents.mockReturnValue(throwError(() => ({ error: { detail: 'Fallo' } })));
    component.goToFolder(2, '2026');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('aún no tiene documentos');
  });

  it('ofrece crear la primera carpeta cuando el árbol está vacío', async () => {
    await configure();
    tree.mockReturnValue(of([]));
    component.ngOnInit();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aún no hay carpetas');
    buttonsWith('Crear la primera')[0].click();
    expect(open).toHaveBeenCalledOnce();
  });
});
