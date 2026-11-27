package com.gestiondocumental.documents.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.exception.DocumentLockedException;
import com.gestiondocumental.exception.InvalidDocumentStateException;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;

class DocumentStateMachineTest {

    private final DocumentStateMachine stateMachine = new DocumentStateMachine();
    private final CurrentUser.Actor uploader =
            new CurrentUser.Actor(9L, "uploader@ejemplo.local", Role.ROLE_UPLOADER);

    @Test
    void sendToReviewIsAllowedFromDraftAndChangesRequested() {
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                document(DocumentStatus.DRAFT), DocumentStateMachine.Action.SEND_TO_REVIEW, uploader));
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                document(DocumentStatus.CHANGES_REQUESTED),
                DocumentStateMachine.Action.SEND_TO_REVIEW, uploader));
    }

    @Test
    void sendToReviewIsRejectedFromApprovedOrAlreadyInReview() {
        Document approved = document(DocumentStatus.APPROVED);
        Document inReview = document(DocumentStatus.IN_REVIEW);

        assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                approved, DocumentStateMachine.Action.SEND_TO_REVIEW, uploader));
        assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                inReview, DocumentStateMachine.Action.SEND_TO_REVIEW, uploader));
    }

    @Test
    void editingIsBlockedInReviewAndApproved() {
        assertThrows(DocumentLockedException.class,
                () -> stateMachine.assertEditable(document(DocumentStatus.IN_REVIEW)));
        assertThrows(DocumentLockedException.class,
                () -> stateMachine.assertEditable(document(DocumentStatus.APPROVED)));
        assertDoesNotThrow(() -> stateMachine.assertEditable(document(DocumentStatus.DRAFT)));
        assertDoesNotThrow(() -> stateMachine.assertEditable(document(DocumentStatus.CHANGES_REQUESTED)));
    }

    @Test
    void deletedDocumentCannotTransition() {
        Document deleted = document(DocumentStatus.DRAFT);
        deleted.setDeletedAt(Instant.now());

        assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                deleted, DocumentStateMachine.Action.SEND_TO_REVIEW, uploader));
    }

    private Document document(DocumentStatus status) {
        Document document = new Document();
        document.setId(100L);
        document.setStatus(status);
        document.setCreatedBy(9L);
        return document;
    }
}
