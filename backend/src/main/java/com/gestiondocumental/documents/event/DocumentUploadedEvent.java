package com.gestiondocumental.documents.event;

import java.util.Map;

/** Evento de dominio para la acción de auditoría {@code UPLOAD}. */
public record DocumentUploadedEvent(Long documentId, Long userId, String userRole,
                                    int version, Map<String, Object> metadata) {
}
