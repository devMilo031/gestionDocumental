package com.gestiondocumental.folders.dto.response;

import java.util.List;

public record FolderNodeResponse(Long id, String name, Long parentId,
                                 List<FolderNodeResponse> children) {
}
