package com.gestiondocumental.audit.dto.response;

import java.util.List;

/** Respuesta paginada de la auditoría global; evita serializar el {@code Page} de Spring. */
public record AuditPageResponse(List<AuditEntryResponse> content, int page, int size,
                                long totalElements, int totalPages) {
}
