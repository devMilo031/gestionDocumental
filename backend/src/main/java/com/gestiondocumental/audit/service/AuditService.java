package com.gestiondocumental.audit.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gestiondocumental.audit.dto.response.AuditEntryResponse;
import com.gestiondocumental.audit.dto.response.AuditPageResponse;
import com.gestiondocumental.audit.entity.DocumentAudit;
import com.gestiondocumental.audit.mapper.AuditMapper;
import com.gestiondocumental.audit.repository.DocumentAuditRepository;
import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.event.DocumentDeletedEvent;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.exception.InvalidAuditFilterException;
import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

@Service
public class AuditService {

    private static final int MAX_PAGE_SIZE = 100;

    private final DocumentAuditRepository auditRepository;
    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;

    public AuditService(DocumentAuditRepository auditRepository, UserRepository userRepository,
                        DocumentRepository documentRepository) {
        this.auditRepository = auditRepository;
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
    }

    /** Se ejecuta en BEFORE_COMMIT: el insert comparte la transacción del upload (CU-05). */
    @Transactional
    public void record(DocumentUploadedEvent event) {
        record(new DocumentAuditEvent(event.documentId(), event.userId(), event.userRole(),
                event.version(), DocumentAuditEvent.Action.UPLOAD, event.metadata()));
    }

    /** Registra cualquier transición de Fase 3 en la misma transacción que el cambio de estado. */
    @Transactional
    public void record(DocumentAuditEvent event) {
        User user = userRepository.findById(event.userId())
                .orElseThrow(() -> new ResourceNotFoundException("El usuario de la auditoría no existe"));

        DocumentAudit audit = new DocumentAudit();
        audit.setDocumentId(event.documentId());
        audit.setUser(user);
        audit.setUserRole(event.userRole());
        audit.setActionType(event.action().name());
        audit.setDocumentVersion(event.version());
        audit.setMetadata(event.metadata());

        auditRepository.save(audit);
    }

    /** Borrado lógico: la acción DELETED también se escribe antes del commit. */
    @Transactional
    public void record(DocumentDeletedEvent event) {
        record(new DocumentAuditEvent(event.documentId(), event.userId(), event.userRole(),
                event.version(), DocumentAuditEvent.Action.DELETED, event.metadata()));
    }

    /**
     * Timeline de un documento, eliminado incluido: se busca por id sin el filtro de borrado
     * y se ordena de más reciente a más antiguo.
     */
    @Transactional(readOnly = true)
    public List<AuditEntryResponse> findByDocumentId(Long documentId) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("El documento no existe"));
        return auditRepository.findByDocumentIdOrderByOccurredAtDesc(documentId).stream()
                .map(audit -> AuditMapper.toResponse(audit, document.getTitle()))
                .toList();
    }

    /** Auditoría global de ADMIN con filtros opcionales y paginación acotada. */
    @Transactional(readOnly = true)
    public AuditPageResponse findAll(Long userId, String actionType, Instant from, Instant to,
                                     int page, int size) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidAuditFilterException(
                    "La fecha desde no puede ser posterior a la fecha hasta");
        }
        String normalizedAction = actionType == null || actionType.isBlank()
                ? null : parseAction(actionType);

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        PageRequest pageable = PageRequest.of(safePage, safeSize,
                Sort.by(Sort.Direction.DESC, "occurredAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Page<DocumentAudit> result = auditRepository.findFiltered(userId, normalizedAction,
                from, to, pageable);

        // Un documento borrado sigue existiendo en BD: su título debe seguir visible.
        List<Long> documentIds = result.getContent().stream().map(DocumentAudit::getDocumentId).toList();
        Map<Long, String> titles = documentRepository.findAllById(documentIds).stream()
                .collect(Collectors.toMap(Document::getId, Document::getTitle));
        List<AuditEntryResponse> content = result.getContent().stream()
                .map(audit -> AuditMapper.toResponse(audit, titles.get(audit.getDocumentId())))
                .toList();

        return new AuditPageResponse(content, safePage, safeSize,
                result.getTotalElements(), result.getTotalPages());
    }

    private String parseAction(String actionType) {
        try {
            return DocumentAuditEvent.Action.valueOf(actionType.trim().toUpperCase(Locale.ROOT)).name();
        } catch (IllegalArgumentException ex) {
            throw new InvalidAuditFilterException("Tipo de acción no válido: " + actionType);
        }
    }
}
