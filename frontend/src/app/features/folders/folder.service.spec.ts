import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DocumentResponse } from '../documents/document.model';
import { FolderNodeResponse, FolderResponse } from './folder.model';
import { FolderService } from './folder.service';

const tree: FolderNodeResponse[] = [
  {
    id: 1,
    name: 'Proyectos',
    parentId: null,
    children: [
      { id: 2, name: '2026', parentId: 1, children: [] },
    ],
  },
];

const created: FolderResponse = {
  id: 3,
  name: 'Contratos',
  parentId: 2,
  path: '/1/2/3/',
  breadcrumbs: [
    { id: 1, name: 'Proyectos' },
    { id: 2, name: '2026' },
    { id: 3, name: 'Contratos' },
  ],
};

const document: DocumentResponse = {
  id: 10,
  title: 'contrato.pdf',
  folderId: 3,
  currentVersion: 1,
  status: 'DRAFT',
  createdAt: '2026-11-26T10:00:00Z',
};

describe('FolderService', () => {
  let service: FolderService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FolderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('carga el árbol completo', () => {
    service.tree().subscribe((nodes) => expect(nodes).toEqual(tree));

    const request = httpMock.expectOne('/api/folders/tree');
    expect(request.request.method).toBe('GET');
    request.flush(tree);
  });

  it('carga las migas de pan de una carpeta', () => {
    service.breadcrumbs(3).subscribe((crumbs) => expect(crumbs).toEqual(created.breadcrumbs));

    const request = httpMock.expectOne('/api/folders/3/breadcrumbs');
    expect(request.request.method).toBe('GET');
    request.flush(created.breadcrumbs);
  });

  it('crea carpetas con el nombre y el padre implícito', () => {
    service.create('Contratos', 2).subscribe((folder) => expect(folder).toEqual(created));

    const request = httpMock.expectOne('/api/folders');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'Contratos', parentId: 2 });
    request.flush(created);
  });

  it('permite crear carpetas en la raíz con parentId null', () => {
    service.create('Proyectos', null).subscribe();

    const request = httpMock.expectOne('/api/folders');
    expect(request.request.body).toEqual({ name: 'Proyectos', parentId: null });
    request.flush(created);
  });

  it('lista los documentos de una carpeta', () => {
    service.documents(3).subscribe((documents) => expect(documents).toEqual([document]));

    const request = httpMock.expectOne('/api/folders/3/documents');
    expect(request.request.method).toBe('GET');
    request.flush([document]);
  });
});
