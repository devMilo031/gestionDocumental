package com.gestiondocumental.documents.dto.request;

import jakarta.validation.constraints.Size;

/** Comentario opcional al aprobar; obligatorio al devolver (validado en el servicio). */
public record DecisionRequest(@Size(max = 2000) String comment) {
}
