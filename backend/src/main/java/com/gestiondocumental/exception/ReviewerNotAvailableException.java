package com.gestiondocumental.exception;

/** No existe un revisor activo con el rol de aprobación para la operación. */
public class ReviewerNotAvailableException extends RuntimeException {

    public ReviewerNotAvailableException(String detail) {
        super(detail);
    }
}
