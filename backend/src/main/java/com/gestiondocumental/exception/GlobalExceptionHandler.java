package com.gestiondocumental.exception;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import com.gestiondocumental.exception.AccountDisabledException;
import com.gestiondocumental.exception.AccountLockedException;
import com.gestiondocumental.exception.DuplicateEmailException;
import com.gestiondocumental.exception.InvalidCredentialsException;
import com.gestiondocumental.exception.ResourceNotFoundException;

import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidation(MethodArgumentNotValidException ex,
                                                          HttpServletRequest request) {
        ProblemDetail problem = build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "Validación incorrecta", "Uno o más campos no son válidos", request);

        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error -> errors.put(
                error.getField(),
                error.getDefaultMessage() == null ? "valor inválido" : error.getDefaultMessage()));
        problem.setProperty("errors", errors);

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(problem);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleUnreadableBody(HttpMessageNotReadableException ex,
                                                              HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "Validación incorrecta", "El cuerpo de la petición no es JSON válido", request);
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<ProblemDetail> handleInvalidCredentials(InvalidCredentialsException ex,
                                                                  HttpServletRequest request) {
        return response(HttpStatus.UNAUTHORIZED, "AUTH_INVALID_CREDENTIALS",
                "No autorizado", ex.getMessage(), request);
    }

    @ExceptionHandler(AccountDisabledException.class)
    public ResponseEntity<ProblemDetail> handleAccountDisabled(AccountDisabledException ex,
                                                               HttpServletRequest request) {
        return response(HttpStatus.FORBIDDEN, "AUTH_ACCOUNT_DISABLED",
                "Cuenta deshabilitada", ex.getMessage(), request);
    }

    @ExceptionHandler(AccountLockedException.class)
    public ResponseEntity<ProblemDetail> handleAccountLocked(AccountLockedException ex,
                                                             HttpServletRequest request) {
        return response(HttpStatus.FORBIDDEN, "AUTH_ACCOUNT_LOCKED",
                "Cuenta bloqueada", ex.getMessage(), request);
    }

    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<ProblemDetail> handleDuplicateEmail(DuplicateEmailException ex,
                                                              HttpServletRequest request) {
        return response(HttpStatus.CONFLICT, "USER_EMAIL_TAKEN",
                "Correo duplicado", ex.getMessage(), request);
    }

    @ExceptionHandler(InvalidAuditFilterException.class)
    public ResponseEntity<ProblemDetail> handleInvalidAuditFilter(InvalidAuditFilterException ex,
                                                                  HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Validación incorrecta",
                ex.getMessage(), request);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ProblemDetail> handleTypeMismatch(MethodArgumentTypeMismatchException ex,
                                                            HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Validación incorrecta",
                "Valor no válido para el parámetro " + ex.getName(), request);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleResourceNotFound(ResourceNotFoundException ex,
                                                                HttpServletRequest request) {
        return response(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND",
                "Recurso no encontrado", ex.getMessage(), request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handleAccessDenied(AccessDeniedException ex,
                                                            HttpServletRequest request) {
        return response(HttpStatus.FORBIDDEN, "ACCESS_DENIED", "Acceso denegado",
                "No tienes permisos para realizar esta operación", request);
    }

    @ExceptionHandler({EntityNotFoundException.class, NoSuchElementException.class,
            NoResourceFoundException.class, NoHandlerFoundException.class})
    public ResponseEntity<ProblemDetail> handleNotFound(Exception ex, HttpServletRequest request) {
        return response(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", "Recurso no encontrado",
                "El recurso solicitado no existe", request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> handleConflict(DataIntegrityViolationException ex,
                                                        HttpServletRequest request) {
        return response(HttpStatus.CONFLICT, "CONFLICT", "Conflicto de datos",
                "La operación entra en conflicto con los datos existentes", request);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ProblemDetail> handleFileTooLarge(MaxUploadSizeExceededException ex,
                                                            HttpServletRequest request) {
        return response(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "Archivo demasiado grande",
                "El archivo supera el tamaño máximo permitido", request);
    }

    @ExceptionHandler(DuplicateFolderNameException.class)
    public ResponseEntity<ProblemDetail> handleDuplicateFolder(DuplicateFolderNameException ex,
                                                               HttpServletRequest request) {
        return response(HttpStatus.CONFLICT, "FOLDER_DUPLICATE_NAME", "Nombre de carpeta duplicado",
                ex.getMessage(), request);
    }

    @ExceptionHandler(InvalidFolderNameException.class)
    public ResponseEntity<ProblemDetail> handleInvalidFolderName(InvalidFolderNameException ex,
                                                                 HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Validación incorrecta",
                ex.getMessage(), request);
    }

    @ExceptionHandler(InvalidFileException.class)
    public ResponseEntity<ProblemDetail> handleInvalidFile(InvalidFileException ex,
                                                           HttpServletRequest request) {
        boolean tooLarge = ex.kind() == InvalidFileException.Kind.TOO_LARGE;
        return response(tooLarge ? HttpStatus.PAYLOAD_TOO_LARGE : HttpStatus.BAD_REQUEST,
                tooLarge ? "FILE_TOO_LARGE" : "FILE_INVALID_TYPE",
                tooLarge ? "Archivo demasiado grande" : "Archivo no válido",
                ex.getMessage(), request);
    }

    @ExceptionHandler(InvalidDocumentStateException.class)
    public ResponseEntity<ProblemDetail> handleInvalidState(InvalidDocumentStateException ex,
                                                             HttpServletRequest request) {
        return response(HttpStatus.CONFLICT, "DOCUMENT_INVALID_STATE", "Estado del documento inválido",
                ex.getMessage(), request);
    }

    @ExceptionHandler(DocumentLockedException.class)
    public ResponseEntity<ProblemDetail> handleLocked(DocumentLockedException ex,
                                                      HttpServletRequest request) {
        return response(HttpStatus.CONFLICT, "DOCUMENT_LOCKED", "Documento bloqueado",
                ex.getMessage(), request);
    }

    @ExceptionHandler(CommentRequiredException.class)
    public ResponseEntity<ProblemDetail> handleCommentRequired(CommentRequiredException ex,
                                                               HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "COMMENT_REQUIRED", "Comentario obligatorio",
                ex.getMessage(), request);
    }

    @ExceptionHandler(ReviewerNotAvailableException.class)
    public ResponseEntity<ProblemDetail> handleReviewerUnavailable(ReviewerNotAvailableException ex,
                                                                    HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "REVIEWER_NOT_AVAILABLE", "Revisor no disponible",
                ex.getMessage(), request);
    }

    @ExceptionHandler(ReviewerNotAssignedException.class)
    public ResponseEntity<ProblemDetail> handleReviewerNotAssigned(ReviewerNotAssignedException ex,
                                                                    HttpServletRequest request) {
        return response(HttpStatus.FORBIDDEN, "REVIEWER_NOT_ASSIGNED", "Revisor no asignado",
                ex.getMessage(), request);
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ProblemDetail> handleOptimisticLock(OptimisticLockingFailureException ex,
                                                              HttpServletRequest request) {
        return response(HttpStatus.CONFLICT, "DOCUMENT_CONFLICT", "Conflicto de concurrencia",
                "El documento fue modificado por otra petición; vuelve a intentarlo", request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex, HttpServletRequest request) {
        log.error("Error no controlado al procesar {}", request.getRequestURI(), ex);
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Error interno",
                "Se produjo un error inesperado", request);
    }

    private ResponseEntity<ProblemDetail> response(HttpStatus status, String code, String title,
                                                   String detail, HttpServletRequest request) {
        return ResponseEntity.status(status).body(build(status, code, title, detail, request));
    }

    private ProblemDetail build(HttpStatus status, String code, String title, String detail,
                                HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setType(URI.create("urn:gestion-documental:" + code));
        problem.setTitle(title);
        problem.setInstance(URI.create(request.getRequestURI()));
        problem.setProperty("code", code);
        return problem;
    }
}
