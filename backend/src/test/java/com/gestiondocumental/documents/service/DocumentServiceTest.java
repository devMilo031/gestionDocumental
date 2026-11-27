package com.gestiondocumental.documents.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.gestiondocumental.config.FileProperties;
import com.gestiondocumental.documents.dto.request.SendToReviewRequest;
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.documents.entity.DocumentVersion;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.documents.repository.DocumentVersionRepository;
import com.gestiondocumental.documents.storage.FileStorageService;
import com.gestiondocumental.exception.InvalidFileException;
import com.gestiondocumental.exception.InvalidDocumentStateException;
import com.gestiondocumental.exception.ReviewerNotAvailableException;
import com.gestiondocumental.folders.entity.Folder;
import com.gestiondocumental.folders.repository.FolderRepository;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class DocumentServiceTest {

    @Mock
    private DocumentRepository documentRepository;
    @Mock
    private DocumentVersionRepository versionRepository;
    @Mock
    private FolderRepository folderRepository;
    @Mock
    private FileStorageService fileStorage;
    @Mock
    private ApplicationEventPublisher eventPublisher;
    @Mock
    private UserRepository userRepository;

    private DocumentService documentService;
    private CurrentUser.Actor actor;
    private Folder folder;

    @BeforeEach
    void setUp() {
        documentService = new DocumentService(documentRepository, versionRepository, folderRepository,
                fileStorage, new FileProperties(20, List.of("pdf", "docx", "xlsx")), eventPublisher,
                new DocumentStateMachine(), userRepository);
        actor = new CurrentUser.Actor(9L, "uploader@ejemplo.local", Role.ROLE_UPLOADER);
        folder = new Folder();
        folder.setId(7L);
        folder.setName("Contratos");
        folder.setPath("/7/");
    }

    @AfterEach
    void clearSynchronization() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void uploadCreatesDraftDocumentVersionUploadsFileAndPublishesEvent() throws Exception {
        byte[] content = "contenido del contrato".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile("files[]", "Contrato 2026.pdf",
                "application/pdf", content);
        stubSuccessfulUpload();

        List<DocumentResponse> result = documentService.upload(List.of(file), 7L, actor);

        assertEquals(1, result.size());
        assertEquals(100L, result.get(0).id());
        assertEquals("Contrato 2026.pdf", result.get(0).title());
        assertEquals(7L, result.get(0).folderId());
        assertEquals(1, result.get(0).currentVersion());
        assertEquals(DocumentStatus.DRAFT, result.get(0).status());

        ArgumentCaptor<String> keyCaptor = ArgumentCaptor.forClass(String.class);
        verify(fileStorage).put(any(InputStream.class), keyCaptor.capture(), eq("application/pdf"));
        assertTrue(keyCaptor.getValue().matches(
                "documents/7/100/v1/[0-9a-f-]+_contrato_2026\\.pdf"));

        ArgumentCaptor<DocumentVersion> versionCaptor = ArgumentCaptor.forClass(DocumentVersion.class);
        verify(versionRepository).save(versionCaptor.capture());
        DocumentVersion version = versionCaptor.getValue();
        assertEquals(1, version.getVersionNumber());
        assertEquals(keyCaptor.getValue(), version.getStorageKey());
        assertEquals(content.length, version.getSizeBytes());
        assertEquals(9L, version.getUploadedBy());
        assertEquals(HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content)),
                version.getChecksumSha256());

        ArgumentCaptor<DocumentUploadedEvent> eventCaptor =
                ArgumentCaptor.forClass(DocumentUploadedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        DocumentUploadedEvent event = eventCaptor.getValue();
        assertEquals(100L, event.documentId());
        assertEquals(9L, event.userId());
        assertEquals("ROLE_UPLOADER", event.userRole());
        assertEquals(1, event.version());
        assertEquals((long) content.length, event.metadata().get("sizeBytes"));
    }

    @Test
    void uploadRejectsInvalidExtensionBeforeWritingAnything() {
        MockMultipartFile file = new MockMultipartFile("files[]", "virus.exe",
                "application/octet-stream", new byte[]{1, 2, 3});
        when(folderRepository.findById(7L)).thenReturn(Optional.of(folder));

        InvalidFileException ex = assertThrows(InvalidFileException.class,
                () -> documentService.upload(List.of(file), 7L, actor));

        assertEquals(InvalidFileException.Kind.INVALID_TYPE, ex.kind());
        verifyNoInteractions(fileStorage, eventPublisher);
        verify(documentRepository, never()).save(any());
        verify(versionRepository, never()).save(any());
    }

    @Test
    void uploadRejectsFileLargerThanConfiguredMaximum() {
        byte[] tooLarge = new byte[1024 * 1024 + 1];
        documentService = new DocumentService(documentRepository, versionRepository, folderRepository,
                fileStorage, new FileProperties(1, List.of("pdf", "docx", "xlsx")), eventPublisher,
                new DocumentStateMachine(), userRepository);
        MockMultipartFile file = new MockMultipartFile("files[]", "grande.pdf",
                "application/pdf", tooLarge);
        when(folderRepository.findById(7L)).thenReturn(Optional.of(folder));

        InvalidFileException ex = assertThrows(InvalidFileException.class,
                () -> documentService.upload(List.of(file), 7L, actor));

        assertEquals(InvalidFileException.Kind.TOO_LARGE, ex.kind());
        verifyNoInteractions(fileStorage, eventPublisher);
        verify(documentRepository, never()).save(any());
    }

    @Test
    void s3ObjectIsDeletedWhenTransactionRollsBack() {
        TransactionSynchronizationManager.initSynchronization();
        MockMultipartFile file = new MockMultipartFile("files[]", "Contrato.pdf",
                "application/pdf", "x".getBytes(StandardCharsets.UTF_8));
        stubSuccessfulUpload();

        documentService.upload(List.of(file), 7L, actor);

        List<TransactionSynchronization> synchronizations =
                new ArrayList<>(TransactionSynchronizationManager.getSynchronizations());
        assertEquals(1, synchronizations.size());
        synchronizations.get(0).afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK);

        ArgumentCaptor<String> keyCaptor = ArgumentCaptor.forClass(String.class);
        verify(fileStorage).delete(keyCaptor.capture());
        assertTrue(keyCaptor.getValue().startsWith("documents/7/100/v1/"));
    }

    @Test
    void s3ObjectIsKeptWhenTransactionCommits() {
        TransactionSynchronizationManager.initSynchronization();
        MockMultipartFile file = new MockMultipartFile("files[]", "Contrato.pdf",
                "application/pdf", "x".getBytes(StandardCharsets.UTF_8));
        stubSuccessfulUpload();

        documentService.upload(List.of(file), 7L, actor);

        List<TransactionSynchronization> synchronizations =
                new ArrayList<>(TransactionSynchronizationManager.getSynchronizations());
        synchronizations.get(0).afterCompletion(TransactionSynchronization.STATUS_COMMITTED);

        verify(fileStorage, never()).delete(any());
    }

    @Test
    void sendToReviewAssignsApproverAndPublishesAuditEvent() {
        Document document = document(DocumentStatus.DRAFT);
        when(documentRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(document));
        when(documentRepository.save(document)).thenAnswer(invocation -> invocation.getArgument(0));
        when(userRepository.findById(11L)).thenReturn(Optional.of(reviewer(11L, true, Role.ROLE_APPROVER)));

        DocumentResponse result = documentService.sendToReview(100L,
                new SendToReviewRequest(11L, "Revisar contrato"), actor);

        assertEquals(DocumentStatus.IN_REVIEW, result.status());
        assertEquals(11L, result.assignedReviewerId());
        ArgumentCaptor<DocumentAuditEvent> eventCaptor =
                ArgumentCaptor.forClass(DocumentAuditEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        DocumentAuditEvent event = eventCaptor.getValue();
        assertEquals(DocumentAuditEvent.Action.SENT_TO_REVIEW, event.action());
        assertEquals(100L, event.documentId());
        assertEquals(9L, event.userId());
        assertEquals(1, event.version());
        assertEquals(11L, event.metadata().get("reviewerId"));
        assertEquals("Revisar contrato", event.metadata().get("note"));
    }

    @Test
    void sendToReviewRejectsApprovedDocument() {
        when(documentRepository.findByIdAndDeletedAtIsNull(100L))
                .thenReturn(Optional.of(document(DocumentStatus.APPROVED)));

        assertThrows(InvalidDocumentStateException.class, () -> documentService.sendToReview(100L,
                new SendToReviewRequest(11L, null), actor));

        verify(documentRepository, never()).save(any());
        verifyNoInteractions(eventPublisher, userRepository);
    }

    @Test
    void sendToReviewRequiresActiveApprover() {
        when(documentRepository.findByIdAndDeletedAtIsNull(100L))
                .thenReturn(Optional.of(document(DocumentStatus.DRAFT)));
        when(userRepository.findById(12L))
                .thenReturn(Optional.of(reviewer(12L, false, Role.ROLE_APPROVER)));
        when(userRepository.findById(13L))
                .thenReturn(Optional.of(reviewer(13L, true, Role.ROLE_UPLOADER)));

        assertThrows(ReviewerNotAvailableException.class, () -> documentService.sendToReview(100L,
                new SendToReviewRequest(12L, null), actor));
        assertThrows(ReviewerNotAvailableException.class, () -> documentService.sendToReview(100L,
                new SendToReviewRequest(13L, null), actor));

        verify(documentRepository, never()).save(any());
        verifyNoInteractions(eventPublisher);
    }

    private Document document(DocumentStatus status) {
        Document document = new Document();
        document.setId(100L);
        document.setFolder(folder);
        document.setTitle("Contrato 2026.pdf");
        document.setCurrentVersion(1);
        document.setStatus(status);
        document.setCreatedBy(9L);
        document.setCreatedAt(Instant.now());
        return document;
    }

    private User reviewer(Long id, boolean active, Role role) {
        User user = new User();
        user.setId(id);
        user.setFullName("Ana Revisor");
        user.setRole(role);
        user.setActive(active);
        return user;
    }

    private void stubSuccessfulUpload() {
        when(folderRepository.findById(7L)).thenReturn(Optional.of(folder));
        when(documentRepository.save(any(Document.class))).thenAnswer(invocation -> {
            Document document = invocation.getArgument(0);
            document.setId(100L);
            document.setCreatedAt(Instant.now());
            return document;
        });
        when(versionRepository.save(any(DocumentVersion.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }
}
