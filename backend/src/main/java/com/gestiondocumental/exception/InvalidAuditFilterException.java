package com.gestiondocumental.exception;

/** Filtro de la auditoría global no válido (acción, rango de fechas o paginación). */
public class InvalidAuditFilterException extends RuntimeException {

    public InvalidAuditFilterException(String message) {
        super(message);
    }
}
