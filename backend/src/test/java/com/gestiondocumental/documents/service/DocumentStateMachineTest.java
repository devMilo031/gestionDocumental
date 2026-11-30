package com.gestiondocumental.documents.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.exception.CommentRequiredException;
import com.gestiondocumental.exception.DocumentLockedException;
import com.gestiondocumental.exception.InvalidDocumentStateException;
import com.gestiondocumental.exception.ReviewerNotAssignedException;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;

class DocumentStateMachineTest {

    private final DocumentStateMachine stateMachine = new DocumentStateMachine();
    private final CurrentUser.Actor uploader =
            new CurrentUser.Actor(9L, "uploader@ejemplo.local", Role.ROLE_UPLOADER);
    private final CurrentUser.Actor approver =
            new CurrentUser.Actor(11L, "revisor@ejemplo.local", Role.ROLE_APPROVER);
    private final CurrentUser.Actor admin =
            new CurrentUser.Actor(1L, "admin@ejemplo.local", Role.ROLE_ADMIN);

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

    @Test
    void approveAndReturnRequireAssignedReviewerInReview() {
        Document assigned = document(DocumentStatus.IN_REVIEW);
        assigned.setAssignedReviewerId(11L);

        assertDoesNotThrow(() -> stateMachine.assertTransition(
                assigned, DocumentStateMachine.Action.APPROVE, approver));
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                assigned, DocumentStateMachine.Action.RETURN, approver));
        assertThrows(ReviewerNotAssignedException.class, () -> stateMachine.assertTransition(
                assigned, DocumentStateMachine.Action.APPROVE, uploader));
        assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                document(DocumentStatus.APPROVED), DocumentStateMachine.Action.RETURN, approver));
    }

    @Test
    void newVersionIsAllowedOnlyAfterReturnAndForOwnerOrAdmin() {
        Document returned = document(DocumentStatus.CHANGES_REQUESTED);
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                returned, DocumentStateMachine.Action.NEW_VERSION, uploader));
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                returned, DocumentStateMachine.Action.NEW_VERSION, admin));
        assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                returned, DocumentStateMachine.Action.NEW_VERSION, approver));

        Document inReview = document(DocumentStatus.IN_REVIEW);
        assertThrows(DocumentLockedException.class, () -> stateMachine.assertTransition(
                inReview, DocumentStateMachine.Action.NEW_VERSION, uploader));
    }

    @Test
    void deleteIsAllowedOnlyInEditableStatusesForOwnerOrAdmin() {
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                document(DocumentStatus.DRAFT), DocumentStateMachine.Action.DELETE, uploader));
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                document(DocumentStatus.CHANGES_REQUESTED), DocumentStateMachine.Action.DELETE, uploader));
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                document(DocumentStatus.DRAFT), DocumentStateMachine.Action.DELETE, admin));
        assertThrows(DocumentLockedException.class, () -> stateMachine.assertTransition(
                document(DocumentStatus.IN_REVIEW), DocumentStateMachine.Action.DELETE, uploader));
        assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                document(DocumentStatus.DRAFT), DocumentStateMachine.Action.DELETE, approver));
    }

    @Test
    void returnCommentCannotBeBlank() {
        assertThrows(CommentRequiredException.class, () -> stateMachine.assertReturnComment("  "));
        assertDoesNotThrow(() -> stateMachine.assertReturnComment("Falta la fecha"));
    }

    @Test
    void uploadIsAllowedFromEveryStatusButDeletedDocumentsRejectEveryAction() {
        for (DocumentStatus status : DocumentStatus.values()) {
            assertDoesNotThrow(() -> stateMachine.assertTransition(
                    document(status), DocumentStateMachine.Action.UPLOAD, uploader), status.name());
        }

        Document deleted = document(DocumentStatus.DRAFT);
        deleted.setDeletedAt(Instant.now());
        for (DocumentStateMachine.Action action : DocumentStateMachine.Action.values()) {
            assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                    deleted, action, uploader), action.name());
        }
    }

    @Test
    void approveAndReturnRejectNonReviewStatusesAndUnassignedReviewers() {
        for (DocumentStatus status : DocumentStatus.values()) {
            if (status == DocumentStatus.IN_REVIEW) {
                continue;
            }
            assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                    document(status), DocumentStateMachine.Action.APPROVE, approver), status.name());
            assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                    document(status), DocumentStateMachine.Action.RETURN, approver), status.name());
        }

        Document unassigned = document(DocumentStatus.IN_REVIEW);
        assertThrows(ReviewerNotAssignedException.class, () -> stateMachine.assertTransition(
                unassigned, DocumentStateMachine.Action.APPROVE, approver));
        assertThrows(ReviewerNotAssignedException.class, () -> stateMachine.assertTransition(
                unassigned, DocumentStateMachine.Action.RETURN, approver));
    }

    @Test
    void newVersionRejectsDraftAndApprovedAndAllowsAdminOnForeignDocument() {
        assertThrows(InvalidDocumentStateException.class, () -> stateMachine.assertTransition(
                document(DocumentStatus.DRAFT), DocumentStateMachine.Action.NEW_VERSION, uploader));
        assertThrows(DocumentLockedException.class, () -> stateMachine.assertTransition(
                document(DocumentStatus.APPROVED), DocumentStateMachine.Action.NEW_VERSION, uploader));

        Document foreign = document(DocumentStatus.CHANGES_REQUESTED);
        foreign.setCreatedBy(50L);
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                foreign, DocumentStateMachine.Action.NEW_VERSION, admin));
    }

    @Test
    void deleteRejectsApprovedAndAllowsAdminOnForeignChangesRequestedDocument() {
        assertThrows(DocumentLockedException.class, () -> stateMachine.assertTransition(
                document(DocumentStatus.APPROVED), DocumentStateMachine.Action.DELETE, uploader));

        Document foreign = document(DocumentStatus.CHANGES_REQUESTED);
        foreign.setCreatedBy(50L);
        assertDoesNotThrow(() -> stateMachine.assertTransition(
                foreign, DocumentStateMachine.Action.DELETE, admin));
    }

    @Test
    void returnCommentRejectsNull() {
        assertThrows(CommentRequiredException.class, () -> stateMachine.assertReturnComment(null));
    }

    private Document document(DocumentStatus status) {
        Document document = new Document();
        document.setId(100L);
        document.setStatus(status);
        document.setCreatedBy(9L);
        return document;
    }
}
