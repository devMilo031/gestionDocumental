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
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.documents.entity.DocumentVersion;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.documents.repository.DocumentVersionRepository;
import com.gestiondocumental.documents.storage.FileStorageService;
import com.gestiondocumental.exception.InvalidFileException;
import com.gestiondocumental.folders.entity.Folder;
import com.gestiondocumental.folders.repository.FolderRepository;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;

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

    private DocumentService documentService;
    private CurrentUser.Actor actor;
    private Folder folder;

    @BeforeEach
    void setUp() {
        documentService = new DocumentService(documentRepository, versionRepository, folderRepository,
                fileStorage, new FileProperties(20, List.of("pdf", "docx", "xlsx")), eventPublisher);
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
                fileStorage, new FileProperties(1, List.of("pdf", "docx", "xlsx")), eventPublisher);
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
