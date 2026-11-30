package com.gestiondocumental.audit.mapper;

import java.util.Map;

import com.gestiondocumental.audit.dto.response.AuditEntryResponse;
import com.gestiondocumental.audit.entity.DocumentAudit;

public final class AuditMapper {

    private AuditMapper() {
    }

    public static AuditEntryResponse toResponse(DocumentAudit audit) {
        return toResponse(audit, null);
    }

    public static AuditEntryResponse toResponse(DocumentAudit audit, String documentTitle) {
        return new AuditEntryResponse(audit.getId(), audit.getDocumentId(), documentTitle,
                audit.getUser() == null ? null : audit.getUser().getFullName(),
                audit.getUserRole(), audit.getActionType(), audit.getDocumentVersion(),
                audit.getMetadata() == null ? Map.of() : Map.copyOf(audit.getMetadata()),
                audit.getOccurredAt());
    }
}
