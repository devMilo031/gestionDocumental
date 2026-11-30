package com.gestiondocumental.documents.service;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import com.gestiondocumental.config.FileProperties;
import com.gestiondocumental.documents.dto.request.SendToReviewRequest;
import com.gestiondocumental.documents.dto.response.CommentResponse;
import com.gestiondocumental.documents.dto.response.DocumentDetailResponse;
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.documents.dto.response.DocumentVersionResponse;
import com.gestiondocumental.documents.dto.response.DownloadResponse;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentComment;
import com.gestiondocumental.documents.entity.DocumentStatus;
import com.gestiondocumental.documents.entity.DocumentVersion;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.event.DocumentDeletedEvent;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;
import com.gestiondocumental.documents.mapper.DocumentMapper;
import com.gestiondocumental.documents.repository.DocumentCommentRepository;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.documents.repository.DocumentVersionRepository;
import com.gestiondocumental.documents.storage.FileStorageService;
import com.gestiondocumental.documents.util.FileNameSanitizer;
import com.gestiondocumental.exception.CommentRequiredException;
import com.gestiondocumental.exception.InvalidFileException;
import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.exception.ReviewerNotAvailableException;
import com.gestiondocumental.folders.entity.Folder;
import com.gestiondocumental.folders.repository.FolderRepository;
import com.gestiondocumental.security.CurrentUser;
import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@Transactional(readOnly = true)
public class DocumentService {

    private static final String ACTION_UPLOAD = "UPLOAD";
    private static final int FIRST_VERSION = 1;
    private static final Duration DOWNLOAD_TTL = Duration.ofMinutes(15);

    private final DocumentRepository documentRepository;
    private final DocumentVersionRepository versionRepository;
    private final FolderRepository folderRepository;
    private final FileStorageService fileStorage;
    private final FileProperties fileProperties;
    private final ApplicationEventPublisher eventPublisher;
    private final DocumentStateMachine stateMachine;
    private final UserRepository userRepository;
    private final DocumentCommentRepository commentRepository;

    public DocumentService(DocumentRepository documentRepository,
                           DocumentVersionRepository versionRepository,
                           FolderRepository folderRepository,
                           FileStorageService fileStorage,
                           FileProperties fileProperties,
                           ApplicationEventPublisher eventPublisher,
                           DocumentStateMachine stateMachine,
                           UserRepository userRepository,
                           DocumentCommentRepository commentRepository) {
        this.documentRepository = documentRepository;
        this.versionRepository = versionRepository;
        this.folderRepository = folderRepository;
        this.fileStorage = fileStorage;
        this.fileProperties = fileProperties;
        this.eventPublisher = eventPublisher;
        this.stateMachine = stateMachine;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
    }

    /** Sube cada archivo como un documento independiente en versión 1 y estado DRAFT. */
    @Transactional
    public List<DocumentResponse> upload(List<MultipartFile> files, Long folderId,
                                         CurrentUser.Actor currentUser) {
        Folder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new ResourceNotFoundException("La carpeta no existe"));
        if (files == null || files.isEmpty()) {
            throw new InvalidFileException(InvalidFileException.Kind.INVALID_TYPE,
                    "Debe seleccionar al menos un archivo");
        }

        List<DocumentResponse> responses = new ArrayList<>();
        for (MultipartFile file : files) {
            String originalFilename = file.getOriginalFilename() == null
                    ? "archivo" : file.getOriginalFilename();
            validate(file, originalFilename);

            Document document = new Document();
            document.setFolder(folder);
            document.setTitle(originalFilename.length() > 255
                    ? originalFilename.substring(0, 255) : originalFilename);
            document.setCurrentVersion(FIRST_VERSION);
            document.setStatus(DocumentStatus.DRAFT);
            document.setCreatedBy(currentUser.id());
            Document saved = documentRepository.save(document);

            String key = buildKey(folderId, saved.getId(), originalFilename);
            boolean synchronizedTransaction = TransactionSynchronizationManager.isSynchronizationActive();
            if (synchronizedTransaction) {
                registerS3Compensation(key);
            }

            byte[] content;
            try {
                content = file.getBytes();
            } catch (IOException ex) {
                throw new InvalidFileException(InvalidFileException.Kind.INVALID_TYPE,
                        "No se pudo leer el archivo " + originalFilename);
            }
            String checksum = sha256(content);

            fileStorage.put(new ByteArrayInputStream(content), key, contentType(originalFilename,
                    file.getContentType()));

            DocumentVersion version = new DocumentVersion();
            version.setDocumentId(saved.getId());
            version.setVersionNumber(FIRST_VERSION);
            version.setStorageKey(key);
            version.setOriginalFilename(originalFilename);
            version.setContentType(contentType(originalFilename, file.getContentType()));
            version.setSizeBytes(content.length);
            version.setChecksumSha256(checksum);
            version.setUploadedBy(currentUser.id());

            try {
                versionRepository.save(version);
                eventPublisher.publishEvent(new DocumentUploadedEvent(
                        saved.getId(),
                        currentUser.id(),
                        currentUser.role().name(),
                        FIRST_VERSION,
                        uploadMetadata(folderId, originalFilename, content.length, checksum)));
            } catch (RuntimeException ex) {
                // Fuera de una transacción gestionada por Spring no hay afterCompletion.
                if (!synchronizedTransaction) {
                    fileStorage.delete(key);
                }
                throw ex;
            }

            responses.add(DocumentMapper.toResponse(saved));
        }
        return responses;
    }

    /** Pasa a IN_REVIEW y asigna un revisor activo con rol ROLE_APPROVER (HU-03). */
    @Transactional
    public DocumentResponse sendToReview(Long documentId, SendToReviewRequest request,
                                         CurrentUser.Actor currentUser) {
        Document document = requireDocument(documentId);
        stateMachine.assertTransition(document, DocumentStateMachine.Action.SEND_TO_REVIEW, currentUser);

        User reviewer = userRepository.findById(request.reviewerId())
                .filter(User::isActive)
                .filter(user -> user.getRole() == Role.ROLE_APPROVER)
                .orElseThrow(() -> new ReviewerNotAvailableException("No hay revisores disponibles"));

        document.setStatus(DocumentStatus.IN_REVIEW);
        document.setAssignedReviewerId(reviewer.getId());
        Document saved = documentRepository.save(document);

        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("reviewerId", reviewer.getId());
        metadata.put("reviewerName", reviewer.getFullName());
        if (request.note() != null && !request.note().isBlank()) {
            metadata.put("note", request.note());
        }
        eventPublisher.publishEvent(new DocumentAuditEvent(saved.getId(), currentUser.id(),
                currentUser.role().name(), saved.getCurrentVersion(),
                DocumentAuditEvent.Action.SENT_TO_REVIEW, metadata));

        return DocumentMapper.toResponse(saved);
    }

    /** Borrado lógico: conserva versiones y auditoría, solo desde un estado editable (HU-05). */
    @Transactional
    public void delete(Long documentId, CurrentUser.Actor currentUser) {
        Document document = requireDocument(documentId);
        stateMachine.assertTransition(document, DocumentStateMachine.Action.DELETE, currentUser);

        document.setDeletedAt(Instant.now());
        documentRepository.save(document);

        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("title", document.getTitle());
        metadata.put("folderId", document.getFolder().getId());
        eventPublisher.publishEvent(new DocumentDeletedEvent(document.getId(), currentUser.id(),
                currentUser.role().name(), document.getCurrentVersion(), metadata));
    }

    /** Sube la versión siguiente tras una devolución; conserva las anteriores (HU-05/HU-04). */
    @Transactional
    public DocumentVersionResponse uploadNewVersion(Long documentId, MultipartFile file,
                                                    CurrentUser.Actor currentUser) {
        Document document = requireDocument(documentId);
        stateMachine.assertTransition(document, DocumentStateMachine.Action.NEW_VERSION, currentUser);

        String originalFilename = file.getOriginalFilename() == null
                ? "archivo" : file.getOriginalFilename();
        validate(file, originalFilename);

        int nextVersion = document.getCurrentVersion() + 1;
        String key = buildKey(document.getFolder().getId(), documentId, nextVersion, originalFilename);
        boolean synchronizedTransaction = TransactionSynchronizationManager.isSynchronizationActive();
        if (synchronizedTransaction) {
            registerS3Compensation(key);
        }

        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException ex) {
            throw new InvalidFileException(InvalidFileException.Kind.INVALID_TYPE,
                    "No se pudo leer el archivo " + originalFilename);
        }
        String checksum = sha256(content);
        String contentType = contentType(originalFilename, file.getContentType());

        DocumentVersion version = new DocumentVersion();
        version.setDocumentId(documentId);
        version.setVersionNumber(nextVersion);
        version.setStorageKey(key);
        version.setOriginalFilename(originalFilename);
        version.setContentType(contentType);
        version.setSizeBytes(content.length);
        version.setChecksumSha256(checksum);
        version.setUploadedBy(currentUser.id());

        try {
            fileStorage.put(new ByteArrayInputStream(content), key, contentType);
            versionRepository.save(version);

            document.setCurrentVersion(nextVersion);
            document.setStatus(DocumentStatus.DRAFT);
            document.setAssignedReviewerId(null);
            documentRepository.save(document);

            Map<String, Object> metadata = new LinkedHashMap<>();
            metadata.put("original_filename", originalFilename);
            metadata.put("filename", originalFilename);
            metadata.put("sizeBytes", content.length);
            metadata.put("checksumSha256", checksum);
            eventPublisher.publishEvent(new DocumentAuditEvent(documentId, currentUser.id(),
                    currentUser.role().name(), nextVersion,
                    DocumentAuditEvent.Action.NEW_VERSION, metadata));
        } catch (RuntimeException ex) {
            if (!synchronizedTransaction) {
                fileStorage.delete(key);
            }
            throw ex;
        }
        return DocumentMapper.toVersion(version);
    }

    @Transactional
    public CommentResponse addComment(Long documentId, String comment,
                                      CurrentUser.Actor currentUser) {
        if (comment == null || comment.isBlank()) {
            throw new CommentRequiredException("El comentario no puede estar vacío");
        }
        Document document = requireDocument(documentId);
        DocumentComment saved = saveComment(document, comment.trim(), currentUser);
        publishComment(document, currentUser, saved.getCommentText());

        User author = userRepository.findById(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("El autor del comentario no existe"));
        return DocumentMapper.toComment(saved, author);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> comments(Long documentId) {
        requireDocument(documentId);
        return commentRepository.findByDocumentIdOrderByCreatedAtDesc(documentId).stream()
                .map(comment -> DocumentMapper.toComment(comment,
                        userRepository.findById(comment.getUserId()).orElse(null)))
                .toList();
    }

    private DocumentComment saveComment(Document document, String text,
                                        CurrentUser.Actor currentUser) {
        DocumentComment comment = new DocumentComment();
        comment.setDocumentId(document.getId());
        comment.setVersionNumber(document.getCurrentVersion());
        comment.setUserId(currentUser.id());
        comment.setCommentText(text);
        return commentRepository.save(comment);
    }

    private void publishComment(Document document, CurrentUser.Actor currentUser, String text) {
        eventPublisher.publishEvent(new DocumentAuditEvent(document.getId(), currentUser.id(),
                currentUser.role().name(), document.getCurrentVersion(),
                DocumentAuditEvent.Action.COMMENT,
                Map.of("comment_text", text, "comment", text)));
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> findByFolder(Long folderId) {
        return documentRepository.findByFolderIdAndDeletedAtIsNullOrderByCreatedAtDesc(folderId)
                .stream()
                .map(DocumentMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentDetailResponse findById(Long documentId) {
        Document document = requireDocument(documentId);
        DocumentVersionResponse currentVersion = versionRepository
                .findByDocumentIdAndVersionNumber(documentId, document.getCurrentVersion())
                .map(DocumentMapper::toVersion)
                .orElseThrow(() -> new ResourceNotFoundException("La versión del documento no existe"));
        return DocumentMapper.toDetail(document, currentVersion);
    }

    @Transactional(readOnly = true)
    public List<DocumentVersionResponse> versions(Long documentId) {
        requireDocument(documentId);
        return versionRepository.findByDocumentIdOrderByVersionNumberDesc(documentId).stream()
                .map(DocumentMapper::toVersion)
                .toList();
    }

    /** Devuelve una URL presignada con validez de 15 minutos; la API responde 200 {url}. */
    @Transactional(readOnly = true)
    public DownloadResponse downloadUrl(Long documentId, Integer requestedVersion) {
        Document document = requireDocument(documentId);
        int versionNumber = requestedVersion == null ? document.getCurrentVersion() : requestedVersion;
        DocumentVersion version = versionRepository
                .findByDocumentIdAndVersionNumber(documentId, versionNumber)
                .orElseThrow(() -> new ResourceNotFoundException("La versión del documento no existe"));
        return new DownloadResponse(fileStorage.presignedGetUrl(version.getStorageKey(), DOWNLOAD_TTL));
    }

    private Document requireDocument(Long documentId) {
        return documentRepository.findByIdAndDeletedAtIsNull(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("El documento no existe"));
    }

    private void validate(MultipartFile file, String filename) {
        if (!fileProperties.isExtensionAllowed(filename)) {
            throw new InvalidFileException(InvalidFileException.Kind.INVALID_TYPE,
                    "Extensión de archivo no permitida: " + filename);
        }
        if (file.getSize() > fileProperties.maxSizeBytes()) {
            throw new InvalidFileException(InvalidFileException.Kind.TOO_LARGE,
                    "El archivo supera el tamaño máximo de " + fileProperties.maxSizeMb() + " MB");
        }
    }

    private String buildKey(Long folderId, Long documentId, String originalFilename) {
        return buildKey(folderId, documentId, FIRST_VERSION, originalFilename);
    }

    private String buildKey(Long folderId, Long documentId, int version, String originalFilename) {
        return "documents/" + folderId + "/" + documentId + "/v" + version + "/"
                + UUID.randomUUID() + "_" + FileNameSanitizer.sanitize(originalFilename);
    }

    private Map<String, Object> uploadMetadata(Long folderId, String filename, long size, String checksum) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("folderId", folderId);
        metadata.put("original_filename", filename);
        // Alias conservado para el timeline actual de la UI hasta Fase 4.5.
        metadata.put("filename", filename);
        metadata.put("sizeBytes", size);
        metadata.put("checksumSha256", checksum);
        return metadata;
    }

    private String contentType(String filename, String declared) {
        if (declared != null && !declared.isBlank()) {
            return declared;
        }
        String lower = filename.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".pdf")) {
            return "application/pdf";
        }
        if (lower.endsWith(".docx")) {
            return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        }
        if (lower.endsWith(".xlsx")) {
            return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        }
        return "application/octet-stream";
    }

    private String sha256(byte[] content) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 no disponible", ex);
        }
    }

    /** Si la transacción no hace commit, se borra el objeto S3 ya subido. */
    private void registerS3Compensation(String key) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != TransactionSynchronization.STATUS_COMMITTED) {
                    try {
                        fileStorage.delete(key);
                    } catch (RuntimeException ex) {
                        log.warn("No se pudo compensar el objeto S3 {}", key, ex);
                    }
                }
            }
        });
    }
}
