package com.gestiondocumental.reviews.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gestiondocumental.documents.dto.request.DecisionRequest;
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentComment;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.mapper.DocumentMapper;
import com.gestiondocumental.documents.repository.DocumentCommentRepository;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.documents.service.DocumentStateMachine;
import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.security.CurrentUser;

/** Bandeja y decisiones del revisor asignado (HU-04). */
@Service
@Transactional(readOnly = true)
public class ReviewService {

    private final DocumentRepository documentRepository;
    private final DocumentCommentRepository commentRepository;
    private final DocumentStateMachine stateMachine;
    private final ApplicationEventPublisher eventPublisher;

    public ReviewService(DocumentRepository documentRepository,
                         DocumentCommentRepository commentRepository,
                         DocumentStateMachine stateMachine,
                         ApplicationEventPublisher eventPublisher) {
        this.documentRepository = documentRepository;
        this.commentRepository = commentRepository;
        this.stateMachine = stateMachine;
        this.eventPublisher = eventPublisher;
    }

    /** Por defecto solo los documentos asignados al revisor actual. */
    public List<DocumentResponse> pendingQueue(CurrentUser.Actor currentUser) {
        return documentRepository
                .findByDeletedAtIsNullAndStatusAndAssignedReviewerIdOrderByCreatedAtDesc(
                        DocumentStatus.IN_REVIEW, currentUser.id())
                .stream()
                .map(DocumentMapper::toResponse)
                .toList();
    }

    @Transactional
    public DocumentResponse approve(Long documentId, DecisionRequest request,
                                    CurrentUser.Actor currentUser) {
        Document document = requireDocument(documentId);
        stateMachine.assertTransition(document, DocumentStateMachine.Action.APPROVE, currentUser);

        document.setStatus(DocumentStatus.APPROVED);
        Document saved = documentRepository.save(document);

        Map<String, Object> metadata = new LinkedHashMap<>();
        if (request.comment() != null && !request.comment().isBlank()) {
            String comment = request.comment().trim();
            saveComment(saved, comment, currentUser);
            metadata.put("comment_text", comment);
            metadata.put("comment", comment);
        }
        publish(saved, currentUser, DocumentAuditEvent.Action.APPROVED, metadata);
        if (metadata.containsKey("comment")) {
            publishComment(saved, currentUser, (String) metadata.get("comment"));
        }
        return DocumentMapper.toResponse(saved);
    }

    @Transactional
    public DocumentResponse returnForChanges(Long documentId, DecisionRequest request,
                                             CurrentUser.Actor currentUser) {
        Document document = requireDocument(documentId);
        stateMachine.assertReturnComment(request.comment());
        stateMachine.assertTransition(document, DocumentStateMachine.Action.RETURN, currentUser);

        String comment = request.comment().trim();
        saveComment(document, comment, currentUser);
        document.setStatus(DocumentStatus.CHANGES_REQUESTED);
        Document saved = documentRepository.save(document);

        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("comment_text", comment);
        metadata.put("comment", comment);
        publish(saved, currentUser, DocumentAuditEvent.Action.REJECTED, metadata);
        publishComment(saved, currentUser, comment);
        return DocumentMapper.toResponse(saved);
    }

    private void saveComment(Document document, String text, CurrentUser.Actor currentUser) {
        DocumentComment comment = new DocumentComment();
        comment.setDocumentId(document.getId());
        comment.setVersionNumber(document.getCurrentVersion());
        comment.setUserId(currentUser.id());
        comment.setCommentText(text);
        commentRepository.save(comment);
    }

    private void publish(Document document, CurrentUser.Actor currentUser,
                         DocumentAuditEvent.Action action, Map<String, Object> metadata) {
        eventPublisher.publishEvent(new DocumentAuditEvent(document.getId(), currentUser.id(),
                currentUser.role().name(), document.getCurrentVersion(), action, metadata));
    }

    private void publishComment(Document document, CurrentUser.Actor currentUser, String text) {
        publish(document, currentUser, DocumentAuditEvent.Action.COMMENT,
                Map.of("comment_text", text, "comment", text));
    }

    private Document requireDocument(Long documentId) {
        return documentRepository.findByIdAndDeletedAtIsNull(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("El documento no existe"));
    }
}
