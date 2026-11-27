package com.gestiondocumental.documents.dto.response;

import java.time.Instant;

public record CommentResponse(Long id, String authorName, String authorRole, int versionNumber,
                              String commentText, Instant createdAt) {
}
