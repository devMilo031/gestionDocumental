package com.gestiondocumental.folders.dto.response;

import java.util.List;

public record FolderResponse(Long id, String name, Long parentId, String path,
                             List<FolderBreadcrumb> breadcrumbs) {
}
