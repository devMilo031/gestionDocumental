package com.gestiondocumental.audit.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gestiondocumental.audit.dto.response.AuditEntryResponse;
import com.gestiondocumental.audit.entity.DocumentAudit;
import com.gestiondocumental.audit.mapper.AuditMapper;
import com.gestiondocumental.audit.repository.DocumentAuditRepository;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;
import com.gestiondocumental.documents.repository.DocumentRepository;
import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

@Service
public class AuditService {

    private static final String ACTION_UPLOAD = "UPLOAD";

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
        User user = userRepository.findById(event.userId())
                .orElseThrow(() -> new ResourceNotFoundException("El usuario de la auditoría no existe"));

        DocumentAudit audit = new DocumentAudit();
        audit.setDocumentId(event.documentId());
        audit.setUser(user);
        audit.setUserRole(event.userRole());
        audit.setActionType(ACTION_UPLOAD);
        audit.setDocumentVersion(event.version());
        audit.setMetadata(event.metadata());

        auditRepository.save(audit);
    }

    @Transactional(readOnly = true)
    public List<AuditEntryResponse> findByDocumentId(Long documentId) {
        documentRepository.findByIdAndDeletedAtIsNull(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("El documento no existe"));
        return auditRepository.findByDocumentIdOrderByOccurredAtDesc(documentId).stream()
                .map(AuditMapper::toResponse)
                .toList();
    }
}
