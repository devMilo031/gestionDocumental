package com.gestiondocumental.documents.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Revisor destino y nota opcional al enviar un documento a revisión. */
public record SendToReviewRequest(@NotNull Long reviewerId,
                                  @Size(max = 500) String note) {
}
