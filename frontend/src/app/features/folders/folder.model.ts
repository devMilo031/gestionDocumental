/** DTOs de carpetas (HU-06). Espejo de los records del backend. */

export interface FolderBreadcrumb {
  id: number;
  name: string;
}

/** Nodo del árbol devuelto por GET /api/folders/tree. */
export interface FolderNodeResponse extends FolderBreadcrumb {
  parentId: number | null;
  children: FolderNodeResponse[];
}

/** Nodo del árbol aplanado para listas; depth = nivel de anidamiento. */
export interface FlatFolderNode extends FolderBreadcrumb {
  depth: number;
}

/** Respuesta de POST /api/folders. */
export interface FolderResponse extends FolderBreadcrumb {
  parentId: number | null;
  path: string;
  breadcrumbs: FolderBreadcrumb[];
}

export interface CreateFolderRequest {
  name: string;
  parentId: number | null;
}
