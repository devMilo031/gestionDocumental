package com.gestiondocumental.folders.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.service.DocumentService;
import com.gestiondocumental.folders.dto.request.CreateFolderRequest;
import com.gestiondocumental.folders.dto.response.FolderBreadcrumb;
import com.gestiondocumental.folders.dto.response.FolderNodeResponse;
import com.gestiondocumental.folders.dto.response.FolderResponse;
import com.gestiondocumental.folders.service.FolderService;
import com.gestiondocumental.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/folders")
public class FolderController {

    private final FolderService folderService;
    private final DocumentService documentService;
    private final CurrentUser currentUser;

    public FolderController(FolderService folderService, DocumentService documentService,
                            CurrentUser currentUser) {
        this.folderService = folderService;
        this.documentService = documentService;
        this.currentUser = currentUser;
    }

    @GetMapping("/tree")
    public List<FolderNodeResponse> tree() {
        return folderService.tree();
    }

    @GetMapping("/{id}/breadcrumbs")
    public List<FolderBreadcrumb> breadcrumbs(@PathVariable Long id) {
        return folderService.breadcrumbs(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('UPLOADER', 'ADMIN')")
    public FolderResponse create(@Valid @RequestBody CreateFolderRequest request) {
        return folderService.create(request, currentUser.require());
    }

    @GetMapping("/{id}/documents")
    public List<DocumentResponse> documents(@PathVariable Long id) {
        return documentService.findByFolder(id);
    }
}
