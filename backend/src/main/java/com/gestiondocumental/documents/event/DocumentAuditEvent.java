package com.gestiondocumental.documents.event;

import java.util.Map;

/**
 * Evento genérico de auditoría para las transiciones de Fase 3.
 * La acción se mantiene como enum para no poder escribir un valor fuera del CHECK de V6.
 */
public record DocumentAuditEvent(Long documentId, Long userId, String userRole, int version,
                                 Action action, Map<String, Object> metadata) {

    public enum Action {
        UPLOAD,
        NEW_VERSION,
        COMMENT,
        SENT_TO_REVIEW,
        APPROVED,
        REJECTED,
        DELETED
    }
}
