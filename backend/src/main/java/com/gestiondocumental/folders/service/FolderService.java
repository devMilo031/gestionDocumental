package com.gestiondocumental.folders.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gestiondocumental.exception.DuplicateFolderNameException;
import com.gestiondocumental.exception.InvalidFolderNameException;
import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.folders.dto.request.CreateFolderRequest;
import com.gestiondocumental.folders.dto.response.FolderBreadcrumb;
import com.gestiondocumental.folders.dto.response.FolderNodeResponse;
import com.gestiondocumental.folders.dto.response.FolderResponse;
import com.gestiondocumental.folders.entity.Folder;
import com.gestiondocumental.folders.mapper.FolderMapper;
import com.gestiondocumental.folders.repository.FolderRepository;
import com.gestiondocumental.security.CurrentUser;

@Service
@Transactional(readOnly = true)
public class FolderService {

    private static final int MAX_NAME_LENGTH = 120;

    private final FolderRepository folderRepository;

    public FolderService(FolderRepository folderRepository) {
        this.folderRepository = folderRepository;
    }

    @Transactional
    public FolderResponse create(CreateFolderRequest request, CurrentUser.Actor currentUser) {
        String name = request.name() == null ? "" : request.name().trim();
        if (name.isEmpty() || name.length() > MAX_NAME_LENGTH) {
            throw new InvalidFolderNameException("El nombre de la carpeta debe tener entre 1 y 120 caracteres");
        }

        Folder parent = null;
        if (request.parentId() != null) {
            parent = folderRepository.findById(request.parentId())
                    .orElseThrow(() -> new ResourceNotFoundException("La carpeta padre no existe"));
        }
        if (folderRepository.existsByNameIgnoreCaseAndParentId(name, request.parentId())) {
            throw new DuplicateFolderNameException();
        }

        Folder folder = new Folder();
        folder.setName(name);
        folder.setParent(parent);
        folder.setCreatedBy(currentUser.id());
        // La columna es NOT NULL: IDENTITY asigna el id en el primer save y el
        // path definitivo se calcula justo después con ese id.
        folder.setPath("/");

        Folder saved = folderRepository.save(folder);
        String parentPath = parent == null ? "/" : parent.getPath();
        saved.setPath(parentPath + saved.getId() + "/");
        folderRepository.save(saved);

        return FolderMapper.toResponse(saved, breadcrumbsFromPath(saved));
    }

    public List<FolderNodeResponse> tree() {
        List<Folder> folders = folderRepository.findAllByOrderByPathAscNameAsc();
        Map<Long, FolderNodeResponse> nodes = new LinkedHashMap<>();
        for (Folder folder : folders) {
            nodes.put(folder.getId(), FolderMapper.toNode(folder, List.of()));
        }

        List<FolderNodeResponse> roots = new ArrayList<>();
        for (Folder folder : folders) {
            FolderNodeResponse node = nodes.get(folder.getId());
            Long parentId = FolderMapper.parentId(folder);
            FolderNodeResponse parent = parentId == null ? null : nodes.get(parentId);
            if (parent == null) {
                roots.add(node);
            } else {
                parent.children().add(node);
            }
        }
        return roots;
    }

    public List<FolderBreadcrumb> breadcrumbs(Long folderId) {
        Folder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new ResourceNotFoundException("La carpeta no existe"));
        return breadcrumbsFromPath(folder);
    }

    /** Divide el path materializado y devuelve los nombres desde la raíz hasta la carpeta. */
    private List<FolderBreadcrumb> breadcrumbsFromPath(Folder folder) {
        List<Long> ids = Arrays.stream(folder.getPath().split("/"))
                .filter(part -> !part.isBlank())
                .map(Long::valueOf)
                .toList();
        if (ids.isEmpty()) {
            return List.of(FolderMapper.toBreadcrumb(folder));
        }

        Map<Long, Folder> byId = folderRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Folder::getId, Function.identity()));
        return ids.stream()
                .map(id -> {
                    Folder level = byId.get(id);
                    if (level == null) {
                        throw new ResourceNotFoundException("Una carpeta de la ruta no existe");
                    }
                    return FolderMapper.toBreadcrumb(level);
                })
                .toList();
    }
}
