package com.gestiondocumental.documents.event;

import java.util.Map;

/** Evento de borrado lógico: se registra como acción {@code DELETED} en la bitácora. */
public record DocumentDeletedEvent(Long documentId, Long userId, String userRole, int version,
                                   Map<String, Object> metadata) {
}
