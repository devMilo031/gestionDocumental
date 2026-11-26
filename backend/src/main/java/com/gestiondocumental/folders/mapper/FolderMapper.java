package com.gestiondocumental.folders.mapper;

import java.util.ArrayList;
import java.util.List;

import com.gestiondocumental.folders.dto.response.FolderBreadcrumb;
import com.gestiondocumental.folders.dto.response.FolderNodeResponse;
import com.gestiondocumental.folders.dto.response.FolderResponse;
import com.gestiondocumental.folders.entity.Folder;

public final class FolderMapper {

    private FolderMapper() {
    }

    public static FolderResponse toResponse(Folder folder, List<FolderBreadcrumb> breadcrumbs) {
        return new FolderResponse(folder.getId(), folder.getName(), parentId(folder),
                folder.getPath(), List.copyOf(breadcrumbs));
    }

    public static FolderNodeResponse toNode(Folder folder, List<FolderNodeResponse> children) {
        return new FolderNodeResponse(folder.getId(), folder.getName(), parentId(folder),
                new ArrayList<>(children));
    }

    public static FolderBreadcrumb toBreadcrumb(Folder folder) {
        return new FolderBreadcrumb(folder.getId(), folder.getName());
    }

    public static Long parentId(Folder folder) {
        return folder.getParent() == null ? null : folder.getParent().getId();
    }
}
