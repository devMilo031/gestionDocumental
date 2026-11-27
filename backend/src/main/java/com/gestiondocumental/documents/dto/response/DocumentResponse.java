package com.gestiondocumental.documents.dto.response;

import java.time.Instant;

import com.gestiondocumental.documents.entity.DocumentStatus;

public record DocumentResponse(Long id, String title, Long folderId, int currentVersion,
                               DocumentStatus status, Long assignedReviewerId, Instant createdAt) {
}
