package com.gestiondocumental.reviews.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import com.gestiondocumental.documents.dto.request.DecisionRequest;
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentComment;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.repository.DocumentCommentRepository;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.documents.service.DocumentStateMachine;
import com.gestiondocumental.exception.CommentRequiredException;
import com.gestiondocumental.exception.ReviewerNotAssignedException;
import com.gestiondocumental.folders.entity.Folder;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private DocumentRepository documentRepository;
    @Mock
    private DocumentCommentRepository commentRepository;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private ReviewService reviewService;
    private CurrentUser.Actor approver;

    @BeforeEach
    void setUp() {
        reviewService = new ReviewService(documentRepository, commentRepository,
                new DocumentStateMachine(), eventPublisher);
        approver = new CurrentUser.Actor(11L, "revisor@ejemplo.local", Role.ROLE_APPROVER);
    }

    @Test
    void pendingQueueReturnsOnlyDocumentsAssignedToCurrentReviewer() {
        Document assigned = document(DocumentStatus.IN_REVIEW, 11L);
        when(documentRepository
                .findByDeletedAtIsNullAndStatusAndAssignedReviewerIdOrderByCreatedAtDesc(
                        DocumentStatus.IN_REVIEW, 11L))
                .thenReturn(List.of(assigned));

        List<DocumentResponse> result = reviewService.pendingQueue(approver);

        assertEquals(1, result.size());
        assertEquals(100L, result.get(0).id());
        assertEquals(11L, result.get(0).assignedReviewerId());
    }

    @Test
    void approveChangesStatusAndPublishesApprovedAndCommentWhenPresent() {
        Document document = document(DocumentStatus.IN_REVIEW, 11L);
        stubFindAndSave(document);
        when(commentRepository.save(any(DocumentComment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        DocumentResponse result = reviewService.approve(100L, new DecisionRequest("Todo correcto"),
                approver);

        assertEquals(DocumentStatus.APPROVED, result.status());
        ArgumentCaptor<DocumentComment> commentCaptor = ArgumentCaptor.forClass(DocumentComment.class);
        verify(commentRepository).save(commentCaptor.capture());
        assertEquals(2, commentCaptor.getValue().getVersionNumber());
        assertEquals(11L, commentCaptor.getValue().getUserId());
        assertEquals("Todo correcto", commentCaptor.getValue().getCommentText());

        ArgumentCaptor<DocumentAuditEvent> eventCaptor =
                ArgumentCaptor.forClass(DocumentAuditEvent.class);
        verify(eventPublisher, times(2)).publishEvent(eventCaptor.capture());
        assertEquals(DocumentAuditEvent.Action.APPROVED, eventCaptor.getAllValues().get(0).action());
        assertEquals("Todo correcto", eventCaptor.getAllValues().get(0).metadata().get("comment_text"));
        assertEquals(DocumentAuditEvent.Action.COMMENT, eventCaptor.getAllValues().get(1).action());
        assertEquals("Todo correcto", eventCaptor.getAllValues().get(1).metadata().get("comment_text"));
    }

    @Test
    void approveWithoutCommentPublishesOnlyApproved() {
        Document document = document(DocumentStatus.IN_REVIEW, 11L);
        stubFindAndSave(document);

        DocumentResponse result = reviewService.approve(100L, new DecisionRequest(null), approver);

        assertEquals(DocumentStatus.APPROVED, result.status());
        verifyNoInteractions(commentRepository);
        ArgumentCaptor<DocumentAuditEvent> eventCaptor =
                ArgumentCaptor.forClass(DocumentAuditEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertEquals(DocumentAuditEvent.Action.APPROVED, eventCaptor.getValue().action());
    }

    @Test
    void approveIsRejectedWhenReviewerIsNotAssigned() {
        Document document = document(DocumentStatus.IN_REVIEW, 12L);
        when(documentRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(document));

        assertThrows(ReviewerNotAssignedException.class,
                () -> reviewService.approve(100L, new DecisionRequest(null), approver));

        verify(documentRepository, never()).save(any());
        verifyNoInteractions(commentRepository, eventPublisher);
    }

    @Test
    void returnForChangesRequiresComment() {
        Document document = document(DocumentStatus.IN_REVIEW, 11L);
        when(documentRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(document));

        assertThrows(CommentRequiredException.class,
                () -> reviewService.returnForChanges(100L, new DecisionRequest("   "), approver));

        assertEquals(DocumentStatus.IN_REVIEW, document.getStatus());
        verifyNoInteractions(commentRepository, eventPublisher);
    }

    @Test
    void returnForChangesSavesCommentAndPublishesRejectedAndComment() {
        Document document = document(DocumentStatus.IN_REVIEW, 11L);
        stubFindAndSave(document);
        when(commentRepository.save(any(DocumentComment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        DocumentResponse result = reviewService.returnForChanges(100L,
                new DecisionRequest("Falta la fecha"), approver);

        assertEquals(DocumentStatus.CHANGES_REQUESTED, result.status());
        ArgumentCaptor<DocumentComment> commentCaptor = ArgumentCaptor.forClass(DocumentComment.class);
        verify(commentRepository).save(commentCaptor.capture());
        assertEquals(2, commentCaptor.getValue().getVersionNumber());
        assertEquals("Falta la fecha", commentCaptor.getValue().getCommentText());

        ArgumentCaptor<DocumentAuditEvent> eventCaptor =
                ArgumentCaptor.forClass(DocumentAuditEvent.class);
        verify(eventPublisher, times(2)).publishEvent(eventCaptor.capture());
        assertEquals(DocumentAuditEvent.Action.REJECTED, eventCaptor.getAllValues().get(0).action());
        assertEquals("Falta la fecha", eventCaptor.getAllValues().get(0).metadata().get("comment_text"));
        assertEquals(DocumentAuditEvent.Action.COMMENT, eventCaptor.getAllValues().get(1).action());
        assertEquals("Falta la fecha", eventCaptor.getAllValues().get(1).metadata().get("comment_text"));
    }

    private void stubFindAndSave(Document document) {
        when(documentRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(document));
        when(documentRepository.save(document)).thenAnswer(invocation -> invocation.getArgument(0));
    }

    private Document document(DocumentStatus status, Long assignedReviewerId) {
        Folder folder = new Folder();
        folder.setId(7L);
        Document document = new Document();
        document.setId(100L);
        document.setFolder(folder);
        document.setTitle("Contrato.pdf");
        document.setCurrentVersion(2);
        document.setStatus(status);
        document.setAssignedReviewerId(assignedReviewerId);
        document.setCreatedBy(9L);
        document.setCreatedAt(Instant.now());
        return document;
    }
}
