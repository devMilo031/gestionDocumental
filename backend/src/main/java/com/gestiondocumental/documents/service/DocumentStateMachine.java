package com.gestiondocumental.documents.service;

import java.util.EnumSet;
import java.util.Objects;
import java.util.Set;

import org.springframework.stereotype.Component;

import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.exception.CommentRequiredException;
import com.gestiondocumental.exception.DocumentLockedException;
import com.gestiondocumental.exception.InvalidDocumentStateException;
import com.gestiondocumental.exception.ReviewerNotAssignedException;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;

/**
 * Regla central de transiciones: todos los servicios validan aquí antes de cambiar
 * {@code status}. Los controladores nunca escriben el estado directamente.
 */
@Component
public class DocumentStateMachine {

    public enum Action {
        UPLOAD,
        SEND_TO_REVIEW,
        APPROVE,
        RETURN,
        NEW_VERSION,
        DELETE
    }

    private static final Set<DocumentStatus> EDITABLE =
            EnumSet.of(DocumentStatus.DRAFT, DocumentStatus.CHANGES_REQUESTED);

    public void assertTransition(Document document, Action action, CurrentUser.Actor actor) {
        if (document.getDeletedAt() != null) {
            throw new InvalidDocumentStateException("El documento está eliminado");
        }

        switch (action) {
            case UPLOAD -> {
                // Estado inicial: no hay transición previa que validar.
            }
            case SEND_TO_REVIEW -> requireStatus(document, DocumentStatus.DRAFT,
                    DocumentStatus.CHANGES_REQUESTED);
            case APPROVE, RETURN -> {
                requireStatus(document, DocumentStatus.IN_REVIEW);
                if (!Objects.equals(document.getAssignedReviewerId(), actor.id())) {
                    throw new ReviewerNotAssignedException("El documento no está asignado a este revisor");
                }
            }
            case NEW_VERSION -> {
                assertEditable(document);
                requireStatus(document, DocumentStatus.CHANGES_REQUESTED);
                assertOwnerOrAdmin(document, actor,
                        "Solo el cargador del documento o un administrador puede subir una nueva versión");
            }
            case DELETE -> {
                assertEditable(document);
                requireStatus(document, DocumentStatus.DRAFT, DocumentStatus.CHANGES_REQUESTED);
                assertOwnerOrAdmin(document, actor,
                        "Solo el cargador del documento o un administrador puede eliminarlo");
            }
        }
    }

    /** Barrera de API para edición, sobrescritura y borrado. */
    public void assertEditable(Document document) {
        if (!EDITABLE.contains(document.getStatus())) {
            throw new DocumentLockedException(
                    "El documento está bloqueado en estado " + document.getStatus());
        }
    }

    public void assertReturnComment(String comment) {
        if (comment == null || comment.isBlank()) {
            throw new CommentRequiredException("El motivo de la devolución es obligatorio");
        }
    }

    private void assertOwnerOrAdmin(Document document, CurrentUser.Actor actor, String message) {
        if (actor.role() != Role.ROLE_ADMIN
                && !Objects.equals(document.getCreatedBy(), actor.id())) {
            throw new InvalidDocumentStateException(message);
        }
    }

    private void requireStatus(Document document, DocumentStatus... allowed) {
        for (DocumentStatus status : allowed) {
            if (document.getStatus() == status) {
                return;
            }
        }
        throw new InvalidDocumentStateException("Transición no permitida desde el estado "
                + document.getStatus());
    }
}
