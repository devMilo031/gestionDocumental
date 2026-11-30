package com.gestiondocumental.audit.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.gestiondocumental.audit.dto.response.AuditEntryResponse;
import com.gestiondocumental.audit.dto.response.AuditPageResponse;
import com.gestiondocumental.audit.entity.DocumentAudit;
import com.gestiondocumental.audit.repository.DocumentAuditRepository;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.event.DocumentDeletedEvent;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.exception.InvalidAuditFilterException;
import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class AuditServiceTest {

    @Mock
    private DocumentAuditRepository auditRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private DocumentRepository documentRepository;

    private AuditService auditService;

    @BeforeEach
    void setUp() {
        auditService = new AuditService(auditRepository, userRepository, documentRepository);
    }

    @Test
    void deletedEventIsWrittenAsDeletedAction() {
        when(userRepository.findById(9L)).thenReturn(Optional.of(user(9L, "Ana")));
        Map<String, Object> metadata = Map.of("title", "Contrato.pdf", "folderId", 7L);

        auditService.record(new DocumentDeletedEvent(100L, 9L, "ROLE_UPLOADER", 2, metadata));

        ArgumentCaptor<DocumentAudit> captor = ArgumentCaptor.forClass(DocumentAudit.class);
        verify(auditRepository).save(captor.capture());
        assertEquals(100L, captor.getValue().getDocumentId());
        assertEquals("DELETED", captor.getValue().getActionType());
        assertEquals(2, captor.getValue().getDocumentVersion());
        assertEquals("ROLE_UPLOADER", captor.getValue().getUserRole());
        assertEquals(metadata, captor.getValue().getMetadata());
    }

    @Test
    void documentAuditStillWorksForSoftDeletedDocument() {
        Document deleted = document(100L, "Contrato.pdf");
        deleted.setDeletedAt(Instant.now());
        DocumentAudit entry = audit(100L, 9L, "DELETED", Instant.parse("2026-11-29T10:00:00Z"));
        when(documentRepository.findById(100L)).thenReturn(Optional.of(deleted));
        when(auditRepository.findByDocumentIdOrderByOccurredAtDesc(100L)).thenReturn(List.of(entry));

        List<AuditEntryResponse> result = auditService.findByDocumentId(100L);

        assertEquals(1, result.size());
        assertEquals(100L, result.get(0).documentId());
        assertEquals("Contrato.pdf", result.get(0).documentTitle());
        assertEquals("Ana", result.get(0).userName());
        assertEquals("DELETED", result.get(0).actionType());
        assertEquals(Instant.parse("2026-11-29T10:00:00Z"), result.get(0).occurredAt());
    }

    @Test
    void globalAuditFiltersPaginatesAndKeepsTitlesOfDeletedDocuments() {
        Instant from = Instant.parse("2026-11-01T00:00:00Z");
        Instant to = Instant.parse("2026-11-30T00:00:00Z");
        DocumentAudit first = audit(100L, 9L, "DELETED", Instant.parse("2026-11-29T10:00:00Z"));
        DocumentAudit second = audit(101L, 10L, "APPROVED", Instant.parse("2026-11-28T10:00:00Z"));
        PageImpl<DocumentAudit> page = new PageImpl<>(List.of(first, second),
                PageRequest.of(1, 2), 5);
        when(auditRepository.findFiltered(eq(9L), eq("DELETED"), eq(from), eq(to),
                any(Pageable.class))).thenReturn(page);
        when(documentRepository.findAllById(List.of(100L, 101L)))
                .thenReturn(List.of(document(100L, "Contrato.pdf"), document(101L, "Anexo.pdf")));

        AuditPageResponse result = auditService.findAll(9L, "deleted", from, to, 1, 2);

        assertEquals(2, result.content().size());
        assertEquals("Contrato.pdf", result.content().get(0).documentTitle());
        assertEquals("Anexo.pdf", result.content().get(1).documentTitle());
        assertEquals(1, result.page());
        assertEquals(2, result.size());
        assertEquals(5L, result.totalElements());
        assertEquals(3, result.totalPages());

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(auditRepository).findFiltered(eq(9L), eq("DELETED"), eq(from), eq(to),
                pageableCaptor.capture());
        Sort sort = pageableCaptor.getValue().getSort();
        assertEquals(Sort.Direction.DESC, sort.getOrderFor("occurredAt").getDirection());
        assertEquals(Sort.Direction.DESC, sort.getOrderFor("id").getDirection());
    }

    @Test
    void globalAuditRejectsInvalidActionAndInvertedDateRange() {
        assertThrows(InvalidAuditFilterException.class,
                () -> auditService.findAll(null, "NO_EXISTE", null, null, 0, 20));
        assertThrows(InvalidAuditFilterException.class, () -> auditService.findAll(null, null,
                Instant.parse("2026-11-30T00:00:00Z"), Instant.parse("2026-11-01T00:00:00Z"), 0, 20));
    }

    @Test
    void globalAuditClampsPageSize() {
        when(auditRepository.findFiltered(any(), any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        AuditPageResponse result = auditService.findAll(null, null, null, null, -5, 500);

        assertEquals(0, result.page());
        assertEquals(100, result.size());
        assertTrue(result.content().isEmpty());
    }

    @Test
    void uploadEventIsRecordedAsUploadActionKeepingTheOriginalFilename() {
        when(userRepository.findById(9L)).thenReturn(Optional.of(user(9L, "Ana")));
        Map<String, Object> metadata = Map.of("original_filename", "Contrato.pdf",
                "filename", "contrato.pdf");

        auditService.record(new DocumentUploadedEvent(100L, 9L, "ROLE_UPLOADER", 1, metadata));

        ArgumentCaptor<DocumentAudit> captor = ArgumentCaptor.forClass(DocumentAudit.class);
        verify(auditRepository).save(captor.capture());
        assertEquals("UPLOAD", captor.getValue().getActionType());
        assertEquals(1, captor.getValue().getDocumentVersion());
        assertEquals(metadata, captor.getValue().getMetadata());
    }

    @Test
    void everyGenericActionIsWrittenWithItsOwnActionAndMetadata() {
        when(userRepository.findById(9L)).thenReturn(Optional.of(user(9L, "Ana")));

        for (DocumentAuditEvent.Action action : DocumentAuditEvent.Action.values()) {
            auditService.record(new DocumentAuditEvent(100L, 9L, "ROLE_APPROVER", 3,
                    action, Map.of("comment_text", action.name())));
        }

        ArgumentCaptor<DocumentAudit> captor = ArgumentCaptor.forClass(DocumentAudit.class);
        verify(auditRepository, org.mockito.Mockito.times(DocumentAuditEvent.Action.values().length))
                .save(captor.capture());
        assertEquals(7, captor.getAllValues().size());
        for (int i = 0; i < DocumentAuditEvent.Action.values().length; i++) {
            DocumentAudit entry = captor.getAllValues().get(i);
            assertEquals(DocumentAuditEvent.Action.values()[i].name(), entry.getActionType());
            assertEquals("ROLE_APPROVER", entry.getUserRole());
            assertEquals(3, entry.getDocumentVersion());
            assertEquals(Map.of("comment_text", DocumentAuditEvent.Action.values()[i].name()),
                    entry.getMetadata());
        }
    }

    @Test
    void recordFailsWhenTheAuditUserDoesNotExist() {
        when(userRepository.findById(404L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> auditService.record(
                new DocumentAuditEvent(100L, 404L, "ROLE_UPLOADER", 1,
                        DocumentAuditEvent.Action.COMMENT, Map.of())));
    }

    @Test
    void timelineKeepsTheRoleSnapshotAndMetadataAliases() {
        DocumentAudit entry = audit(100L, 9L, "APPROVED", Instant.parse("2026-11-29T10:00:00Z"));
        entry.setUserRole("ROLE_APPROVER");
        entry.setMetadata(Map.of("comment_text", "Revisado", "comment", "Revisado"));
        when(documentRepository.findById(100L)).thenReturn(Optional.of(document(100L, "Contrato.pdf")));
        when(auditRepository.findByDocumentIdOrderByOccurredAtDesc(100L)).thenReturn(List.of(entry));

        AuditEntryResponse result = auditService.findByDocumentId(100L).get(0);

        // El usuario tiene hoy ROLE_UPLOADER: la entrada debe conservar ROLE_APPROVER.
        assertEquals(Role.ROLE_UPLOADER, user(9L, "Ana").getRole());
        assertEquals("ROLE_APPROVER", result.userRole());
        assertEquals(Map.of("comment_text", "Revisado", "comment", "Revisado"), result.metadata());
    }

    @Test
    void globalAuditClampsPageSizeToAtLeastOne() {
        when(auditRepository.findFiltered(any(), any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        AuditPageResponse result = auditService.findAll(null, null, null, null, -5, 0);

        assertEquals(0, result.page());
        assertEquals(1, result.size());
    }

    @Test
    void globalAuditLeavesTheTitleNullWhenTheDocumentCannotBeResolved() {
        DocumentAudit entry = audit(999L, 9L, "DELETED", Instant.parse("2026-11-29T10:00:00Z"));
        when(auditRepository.findFiltered(any(), any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(entry)));
        when(documentRepository.findAllById(List.of(999L))).thenReturn(List.of());

        AuditPageResponse result = auditService.findAll(null, null, null, null, 0, 20);

        assertNull(result.content().get(0).documentTitle());
    }

    private Document document(Long id, String title) {
        Document document = new Document();
        document.setId(id);
        document.setTitle(title);
        return document;
    }

    private DocumentAudit audit(Long documentId, Long userId, String action, Instant occurredAt) {
        DocumentAudit audit = new DocumentAudit();
        audit.setId(1L);
        audit.setDocumentId(documentId);
        audit.setUser(user(userId, "Ana"));
        audit.setUserRole("ROLE_UPLOADER");
        audit.setActionType(action);
        audit.setDocumentVersion(2);
        audit.setMetadata(Map.of("title", "Contrato.pdf"));
        audit.setOccurredAt(occurredAt);
        return audit;
    }

    private User user(Long id, String fullName) {
        User user = new User();
        user.setId(id);
        user.setFullName(fullName);
        user.setRole(Role.ROLE_UPLOADER);
        return user;
    }
}
