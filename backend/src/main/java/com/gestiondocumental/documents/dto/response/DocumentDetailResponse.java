package com.gestiondocumental.documents.dto.response;

import java.time.Instant;

import com.gestiondocumental.documents.entity.DocumentStatus;

/** Detalle del documento con los metadatos del archivo de la versión actual. */
public record DocumentDetailResponse(Long id, String title, Long folderId, int currentVersion,
                                     DocumentStatus status, Long assignedReviewerId, Instant createdAt,
                                     DocumentVersionResponse currentVersionFile) {
}
