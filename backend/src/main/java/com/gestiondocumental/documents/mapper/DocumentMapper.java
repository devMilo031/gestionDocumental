package com.gestiondocumental.documents.mapper;

import com.gestiondocumental.documents.dto.response.DocumentDetailResponse;
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.dto.response.DocumentVersionResponse;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentVersion;

public final class DocumentMapper {

    private DocumentMapper() {
    }

    public static DocumentResponse toResponse(Document document) {
        return new DocumentResponse(document.getId(), document.getTitle(),
                document.getFolder().getId(), document.getCurrentVersion(),
                document.getStatus(), document.getAssignedReviewerId(), document.getCreatedAt());
    }

    public static DocumentDetailResponse toDetail(Document document,
                                                  DocumentVersionResponse currentVersionFile) {
        return new DocumentDetailResponse(document.getId(), document.getTitle(),
                document.getFolder().getId(), document.getCurrentVersion(),
                document.getStatus(), document.getAssignedReviewerId(), document.getCreatedAt(),
                currentVersionFile);
    }

    public static DocumentVersionResponse toVersion(DocumentVersion version) {
        return new DocumentVersionResponse(version.getId(), version.getVersionNumber(),
                version.getOriginalFilename(), version.getContentType(), version.getSizeBytes(),
                version.getChecksumSha256(), version.getCreatedAt());
    }
}
