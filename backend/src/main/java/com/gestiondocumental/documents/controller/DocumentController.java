package com.gestiondocumental.documents.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.gestiondocumental.audit.dto.response.AuditEntryResponse;
import com.gestiondocumental.audit.service.AuditService;
import com.gestiondocumental.documents.dto.request.CommentRequest;
import com.gestiondocumental.documents.dto.request.SendToReviewRequest;
import com.gestiondocumental.documents.dto.response.CommentResponse;
import com.gestiondocumental.documents.dto.response.DocumentDetailResponse;
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.dto.response.DocumentVersionResponse;
import com.gestiondocumental.documents.dto.response.DownloadResponse;
import com.gestiondocumental.documents.service.DocumentService;
import com.gestiondocumental.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;
    private final AuditService auditService;
    private final CurrentUser currentUser;

    public DocumentController(DocumentService documentService, AuditService auditService,
                              CurrentUser currentUser) {
        this.documentService = documentService;
        this.auditService = auditService;
        this.currentUser = currentUser;
    }

    /** Parte multipart: {@code files[]} (múltiple) y campo {@code folderId}. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('UPLOADER', 'ADMIN')")
    public List<DocumentResponse> upload(@RequestParam("folderId") Long folderId,
                                         @RequestParam("files[]") List<MultipartFile> files) {
        return documentService.upload(files, folderId, currentUser.require());
    }

    @PostMapping("/{id}/send-to-review")
    @PreAuthorize("hasAnyRole('UPLOADER', 'ADMIN')")
    public DocumentResponse sendToReview(@PathVariable Long id,
                                         @Valid @RequestBody SendToReviewRequest request) {
        return documentService.sendToReview(id, request, currentUser.require());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('UPLOADER', 'ADMIN')")
    public void delete(@PathVariable Long id) {
        documentService.delete(id, currentUser.require());
    }

    @GetMapping("/{id}")
    public DocumentDetailResponse detail(@PathVariable Long id) {
        return documentService.findById(id);
    }

    @GetMapping("/{id}/versions")
    public List<DocumentVersionResponse> versions(@PathVariable Long id) {
        return documentService.versions(id);
    }

    @PostMapping("/{id}/versions")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('UPLOADER', 'ADMIN')")
    public DocumentVersionResponse uploadNewVersion(@PathVariable Long id,
                                                    @RequestParam("file") MultipartFile file) {
        return documentService.uploadNewVersion(id, file, currentUser.require());
    }

    @PostMapping("/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse addComment(@PathVariable Long id,
                                      @Valid @RequestBody CommentRequest request) {
        return documentService.addComment(id, request.comment(), currentUser.require());
    }

    @GetMapping("/{id}/comments")
    public List<CommentResponse> comments(@PathVariable Long id) {
        return documentService.comments(id);
    }

    /** Contrato elegido: HTTP 200 con {@code {"url": "..."}}; el cliente abre esa URL. */
    @GetMapping("/{id}/download")
    public DownloadResponse download(@PathVariable Long id,
                                     @RequestParam(name = "version", required = false) Integer version) {
        return documentService.downloadUrl(id, version);
    }

    @GetMapping("/{id}/audit")
    public List<AuditEntryResponse> audit(@PathVariable Long id) {
        return auditService.findByDocumentId(id);
    }
}
