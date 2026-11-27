package com.gestiondocumental.exception;

/** El revisor actual no es el asignado al documento. */
public class ReviewerNotAssignedException extends RuntimeException {

    public ReviewerNotAssignedException(String detail) {
        super(detail);
    }
}
