package com.gestiondocumental.folders.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.gestiondocumental.exception.DuplicateFolderNameException;
import com.gestiondocumental.exception.InvalidFolderNameException;
import com.gestiondocumental.folders.dto.request.CreateFolderRequest;
import com.gestiondocumental.folders.dto.response.FolderBreadcrumb;
import com.gestiondocumental.folders.dto.response.FolderNodeResponse;
import com.gestiondocumental.folders.dto.response.FolderResponse;
import com.gestiondocumental.folders.entity.Folder;
import com.gestiondocumental.folders.repository.FolderRepository;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;

@ExtendWith(MockitoExtension.class)
class FolderServiceTest {

    @Mock
    private FolderRepository folderRepository;

    private FolderService folderService;
    private CurrentUser.Actor actor;

    @BeforeEach
    void setUp() {
        folderService = new FolderService(folderRepository);
        actor = new CurrentUser.Actor(9L, "uploader@ejemplo.local", Role.ROLE_UPLOADER);
    }

    @Test
    void createRejectsDuplicateRootName() {
        when(folderRepository.existsByNameIgnoreCaseAndParentId("Proyectos", null)).thenReturn(true);

        DuplicateFolderNameException ex = assertThrows(DuplicateFolderNameException.class,
                () -> folderService.create(new CreateFolderRequest("Proyectos", null), actor));

        assertEquals("Ya existe una carpeta con este nombre en esta ubicación", ex.getMessage());
        verify(folderRepository, never()).save(any());
    }

    @Test
    void createRejectsDuplicateNameInSameLevelIgnoringCase() {
        when(folderRepository.findById(1L)).thenReturn(Optional.of(folder(1L, "Proyectos", null, "/1/")));
        when(folderRepository.existsByNameIgnoreCaseAndParentId("Contratos", 1L)).thenReturn(true);

        assertThrows(DuplicateFolderNameException.class,
                () -> folderService.create(new CreateFolderRequest("Contratos", 1L), actor));

        verify(folderRepository, never()).save(any());
    }

    @Test
    void createAllowsSameNameUnderDifferentParent() {
        Folder parent = folder(1L, "Proyectos", null, "/1/");
        when(folderRepository.findById(1L)).thenReturn(Optional.of(parent));
        when(folderRepository.existsByNameIgnoreCaseAndParentId("Contratos", 1L)).thenReturn(false);
        when(folderRepository.save(any(Folder.class))).thenAnswer(invocation -> {
            Folder toSave = invocation.getArgument(0);
            if (toSave.getId() == null) {
                toSave.setId(4L);
            }
            return toSave;
        });
        Folder created = folder(4L, "Contratos", parent, "/1/4/");
        when(folderRepository.findAllById(List.of(1L, 4L))).thenReturn(List.of(parent, created));

        FolderResponse response = folderService.create(new CreateFolderRequest("Contratos", 1L), actor);

        ArgumentCaptor<Folder> captor = ArgumentCaptor.forClass(Folder.class);
        verify(folderRepository, org.mockito.Mockito.times(2)).save(captor.capture());
        assertEquals("/1/4/", captor.getValue().getPath());
        assertEquals("/1/4/", response.path());
        assertEquals(1L, response.parentId());
        assertEquals(9L, captor.getValue().getCreatedBy());
    }

    @Test
    void createCalculatesRootPath() {
        java.util.List<String> savedPaths = new java.util.ArrayList<>();
        when(folderRepository.existsByNameIgnoreCaseAndParentId("Raiz", null)).thenReturn(false);
        when(folderRepository.save(any(Folder.class))).thenAnswer(invocation -> {
            Folder toSave = invocation.getArgument(0);
            savedPaths.add(toSave.getPath());
            if (toSave.getId() == null) {
                toSave.setId(7L);
            }
            return toSave;
        });
        when(folderRepository.findAllById(List.of(7L)))
                .thenReturn(List.of(folder(7L, "Raiz", null, "/7/")));

        FolderResponse response = folderService.create(new CreateFolderRequest("  Raiz  ", null), actor);

        // La primera inserción no puede llevar path null: la columna es NOT NULL.
        verify(folderRepository, org.mockito.Mockito.times(2)).save(any(Folder.class));
        assertEquals(List.of("/", "/7/"), savedPaths);
        assertEquals("/7/", response.path());
        assertEquals("Raiz", response.name());
        assertNull(response.parentId());
        assertEquals(1, response.breadcrumbs().size());
    }

    @Test
    void createRejectsBlankName() {
        assertThrows(InvalidFolderNameException.class,
                () -> folderService.create(new CreateFolderRequest("   ", null), actor));
        verify(folderRepository, never()).save(any());
    }

    @Test
    void treeReturnsNestedChildren() {
        Folder root = folder(1L, "Proyectos", null, "/1/");
        Folder child = folder(2L, "2026", root, "/1/2/");
        Folder leaf = folder(3L, "Contratos", child, "/1/2/3/");
        Folder secondRoot = folder(4L, "Archivo", null, "/4/");
        when(folderRepository.findAllByOrderByPathAscNameAsc())
                .thenReturn(List.of(root, child, leaf, secondRoot));

        List<FolderNodeResponse> tree = folderService.tree();

        assertEquals(2, tree.size());
        assertEquals("Proyectos", tree.get(0).name());
        assertEquals(1, tree.get(0).children().size());
        assertEquals("2026", tree.get(0).children().get(0).name());
        assertEquals("Contratos", tree.get(0).children().get(0).children().get(0).name());
        assertTrue(tree.get(1).children().isEmpty());
    }

    @Test
    void breadcrumbsReturnsNamesFromRoot() {
        Folder root = folder(1L, "Proyectos", null, "/1/");
        Folder child = folder(2L, "2026", root, "/1/2/");
        Folder leaf = folder(3L, "Contratos", child, "/1/2/3/");
        when(folderRepository.findById(3L)).thenReturn(Optional.of(leaf));
        when(folderRepository.findAllById(List.of(1L, 2L, 3L)))
                .thenReturn(List.of(root, child, leaf));

        List<FolderBreadcrumb> breadcrumbs = folderService.breadcrumbs(3L);

        assertEquals(List.of("Proyectos", "2026", "Contratos"),
                breadcrumbs.stream().map(FolderBreadcrumb::name).toList());
        assertEquals(List.of(1L, 2L, 3L),
                breadcrumbs.stream().map(FolderBreadcrumb::id).toList());
    }

    private Folder folder(Long id, String name, Folder parent, String path) {
        Folder folder = new Folder();
        folder.setId(id);
        folder.setName(name);
        folder.setParent(parent);
        folder.setPath(path);
        folder.setCreatedBy(9L);
        return folder;
    }
}
