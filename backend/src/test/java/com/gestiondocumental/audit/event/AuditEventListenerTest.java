package com.gestiondocumental.audit.event;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import java.util.List;
import java.util.Map;

import org.hibernate.annotations.Immutable;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import com.gestiondocumental.audit.entity.DocumentAudit;
import com.gestiondocumental.audit.service.AuditService;
import com.gestiondocumental.documents.event.DocumentAuditEvent;
import com.gestiondocumental.documents.event.DocumentDeletedEvent;
import com.gestiondocumental.documents.event.DocumentUploadedEvent;

import jakarta.persistence.Column;

class AuditEventListenerTest {

    private static final DocumentUploadedEvent EVENT = new DocumentUploadedEvent(
            11L, 9L, "ROLE_UPLOADER", 1, Map.of("filename", "Contrato.pdf"));
    private static final DocumentDeletedEvent DELETED_EVENT = new DocumentDeletedEvent(11L, 9L,
            "ROLE_UPLOADER", 1, Map.of("title", "Contrato.pdf", "folderId", 7L));

    @Test
    void listenerWritesAuditOnCommitUsingBeforeCommitPhase() throws Exception {
        TransactionalEventListener annotation = AuditEventListener.class
                .getMethod("onDocumentUploaded", DocumentUploadedEvent.class)
                .getAnnotation(TransactionalEventListener.class);
        org.junit.jupiter.api.Assertions.assertEquals(TransactionPhase.BEFORE_COMMIT, annotation.phase());

        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(TestConfig.class)) {
            AuditService auditService = context.getBean(AuditService.class);
            PlatformTransactionManager manager = context.getBean(PlatformTransactionManager.class);

            new TransactionTemplate(manager).execute(status -> {
                context.publishEvent(EVENT);
                verifyNoInteractions(auditService);
                return null;
            });

            verify(auditService).record(EVENT);
        }
    }

    @Test
    void phaseThreeEventsAreAlsoRecordedBeforeCommit() throws Exception {
        DocumentAuditEvent event = new DocumentAuditEvent(11L, 9L, "ROLE_UPLOADER", 1,
                DocumentAuditEvent.Action.SENT_TO_REVIEW, Map.of("reviewerId", 12L));
        TransactionalEventListener annotation = AuditEventListener.class
                .getMethod("onDocumentAuditEvent", DocumentAuditEvent.class)
                .getAnnotation(TransactionalEventListener.class);
        org.junit.jupiter.api.Assertions.assertEquals(TransactionPhase.BEFORE_COMMIT, annotation.phase());

        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(TestConfig.class)) {
            AuditService auditService = context.getBean(AuditService.class);
            PlatformTransactionManager manager = context.getBean(PlatformTransactionManager.class);

            new TransactionTemplate(manager).execute(status -> {
                context.publishEvent(event);
                verifyNoInteractions(auditService);
                return null;
            });

            verify(auditService).record(event);
        }
    }

    @Test
    void deletedEventsAreAlsoRecordedBeforeCommit() throws Exception {
        TransactionalEventListener annotation = AuditEventListener.class
                .getMethod("onDocumentDeleted", DocumentDeletedEvent.class)
                .getAnnotation(TransactionalEventListener.class);
        org.junit.jupiter.api.Assertions.assertEquals(TransactionPhase.BEFORE_COMMIT, annotation.phase());

        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(TestConfig.class)) {
            AuditService auditService = context.getBean(AuditService.class);
            PlatformTransactionManager manager = context.getBean(PlatformTransactionManager.class);

            new TransactionTemplate(manager).execute(status -> {
                context.publishEvent(DELETED_EVENT);
                verifyNoInteractions(auditService);
                return null;
            });

            verify(auditService).record(DELETED_EVENT);
        }
    }

    @Test
    void listenerDoesNotWriteAuditWhenTransactionRollsBack() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(TestConfig.class)) {
            AuditService auditService = context.getBean(AuditService.class);
            PlatformTransactionManager manager = context.getBean(PlatformTransactionManager.class);

            new TransactionTemplate(manager).execute(status -> {
                context.publishEvent(EVENT);
                status.setRollbackOnly();
                return null;
            });

            verifyNoInteractions(auditService);
        }
    }

    @Test
    void eventPublishedWithoutTransactionIsNotRecorded() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(TestConfig.class)) {
            AuditService auditService = context.getBean(AuditService.class);

            context.publishEvent(EVENT);

            verifyNoInteractions(auditService);
        }
    }

    @Test
    void everyDocumentAuditEventActionIsDelegatedBeforeCommit() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(TestConfig.class)) {
            AuditService auditService = context.getBean(AuditService.class);
            PlatformTransactionManager manager = context.getBean(PlatformTransactionManager.class);

            for (DocumentAuditEvent.Action action : DocumentAuditEvent.Action.values()) {
                DocumentAuditEvent event = new DocumentAuditEvent(11L, 9L, "ROLE_UPLOADER",
                        1, action, Map.of("action", action.name()));
                new TransactionTemplate(manager).execute(status -> {
                    context.publishEvent(event);
                    return null;
                });
                verify(auditService).record(event);
            }
        }
    }

    @Test
    void auditServiceFailureAbortsTheTransactionBeforeCommit() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(TestConfig.class)) {
            AuditService auditService = context.getBean(AuditService.class);
            PlatformTransactionManager manager = context.getBean(PlatformTransactionManager.class);
            DocumentAuditEvent event = new DocumentAuditEvent(11L, 9L, "ROLE_UPLOADER", 1,
                    DocumentAuditEvent.Action.APPROVED, Map.of());
            doThrow(new IllegalStateException("No se pudo escribir la auditoría"))
                    .when(auditService).record(any(DocumentAuditEvent.class));

            assertThrows(IllegalStateException.class, () -> new TransactionTemplate(manager)
                    .execute(status -> {
                        context.publishEvent(event);
                        return null;
                    }));
        }
    }

    @Test
    void auditEntityIsImmutableAtJpaLevel() throws Exception {
        // Hibernate no debe emitir UPDATE sobre document_audits: el trigger lo rechazaría.
        assertNotNull(DocumentAudit.class.getAnnotation(Immutable.class));
        for (String fieldName : List.of("occurredAt", "createdAt", "updatedAt")) {
            Column column = DocumentAudit.class.getDeclaredField(fieldName).getAnnotation(Column.class);
            assertNotNull(column);
            assertFalse(column.updatable(), fieldName + " no debe ser updatable");
        }
    }

    @Configuration
    @EnableTransactionManagement
    static class TestConfig {

        @Bean
        PlatformTransactionManager transactionManager() {
            return new FakeTransactionManager();
        }

        @Bean
        AuditService auditService() {
            return mock(AuditService.class);
        }

        @Bean
        AuditEventListener auditEventListener(AuditService auditService) {
            return new AuditEventListener(auditService);
        }
    }

    /** Gestor de transacciones en memoria: permite probar el ciclo real del evento sin BD. */
    static class FakeTransactionManager extends AbstractPlatformTransactionManager {

        @Override
        protected Object doGetTransaction() {
            return new Object();
        }

        @Override
        protected void doBegin(Object transaction, TransactionDefinition definition) {
            // No hay recurso real que abrir.
        }

        @Override
        protected void doCommit(DefaultTransactionStatus status) {
            // No hay recurso real que confirmar.
        }

        @Override
        protected void doRollback(DefaultTransactionStatus status) {
            // No hay recurso real que revertir.
        }
    }
}
