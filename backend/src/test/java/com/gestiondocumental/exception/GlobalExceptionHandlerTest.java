package com.gestiondocumental.exception;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;

/** Contratos RFC 7807 de Fase 3: código, estado HTTP y mensaje del dominio. */
class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapsDocumentStateErrorsToExpectedProblemDetails() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/documents/1/approve");

        assertProblem(handler.handleInvalidState(
                        new InvalidDocumentStateException("Transición no permitida"), request),
                HttpStatus.CONFLICT, "DOCUMENT_INVALID_STATE", "Transición no permitida");
        assertProblem(handler.handleLocked(
                        new DocumentLockedException("Documento bloqueado"), request),
                HttpStatus.CONFLICT, "DOCUMENT_LOCKED", "Documento bloqueado");
        assertProblem(handler.handleCommentRequired(
                        new CommentRequiredException("Motivo obligatorio"), request),
                HttpStatus.BAD_REQUEST, "COMMENT_REQUIRED", "Motivo obligatorio");
        assertProblem(handler.handleReviewerUnavailable(
                        new ReviewerNotAvailableException("No hay revisores disponibles"), request),
                HttpStatus.BAD_REQUEST, "REVIEWER_NOT_AVAILABLE", "No hay revisores disponibles");
        assertProblem(handler.handleReviewerNotAssigned(
                        new ReviewerNotAssignedException("Revisor no asignado"), request),
                HttpStatus.FORBIDDEN, "REVIEWER_NOT_ASSIGNED", "Revisor no asignado");
    }

    @Test
    void mapsConcurrentStateChangesToConflict() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/documents/1/approve");

        ResponseEntity<ProblemDetail> response = handler.handleOptimisticLock(
                new OptimisticLockingFailureException("conflicto"), request);

        assertEquals(HttpStatus.CONFLICT.value(), response.getStatusCode().value());
        assertEquals("DOCUMENT_CONFLICT", response.getBody().getProperties().get("code"));
    }

    private void assertProblem(ResponseEntity<ProblemDetail> response, HttpStatus status,
                               String code, String detail) {
        assertEquals(status.value(), response.getStatusCode().value());
        ProblemDetail problem = response.getBody();
        assertEquals(code, problem.getProperties().get("code"));
        assertEquals(detail, problem.getDetail());
        assertEquals("/api/documents/1/approve", problem.getInstance().toString());
    }
}
