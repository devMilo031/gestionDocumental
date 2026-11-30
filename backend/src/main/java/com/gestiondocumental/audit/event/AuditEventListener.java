package com.gestiondocumental.audit.event;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.gestiondocumental.audit.service.AuditService;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.event.DocumentDeletedEvent;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;

@Component
public class AuditEventListener {

    private final AuditService auditService;

    public AuditEventListener(AuditService auditService) {
        this.auditService = auditService;
    }

    /** BEFORE_COMMIT garantiza que la fila de auditoría y el documento sean atómicos. */
    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void onDocumentUploaded(DocumentUploadedEvent event) {
        auditService.record(event);
    }

    /** Transiciones de revisión, aprobación, comentarios y nuevas versiones. */
    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void onDocumentAuditEvent(DocumentAuditEvent event) {
        auditService.record(event);
    }

    /** El borrado lógico también queda registrado antes del commit. */
    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void onDocumentDeleted(DocumentDeletedEvent event) {
        auditService.record(event);
    }
}
