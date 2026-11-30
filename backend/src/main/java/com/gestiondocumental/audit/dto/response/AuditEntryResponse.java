package com.gestiondocumental.audit.dto.response;

import java.time.Instant;
import java.util.Map;

public record AuditEntryResponse(Long id, Long documentId, String documentTitle, String userName,
                                 String userRole, String actionType, int documentVersion,
                                 Map<String, Object> metadata, Instant occurredAt) {
}
