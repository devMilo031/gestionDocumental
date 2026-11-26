package com.gestiondocumental.documents.dto.response;

import java.time.Instant;

public record DocumentVersionResponse(Long id, int versionNumber, String originalFilename,
                                      String contentType, long sizeBytes,
                                      String checksumSha256, Instant createdAt) {
}
