package com.gestiondocumental.exception;

/** Transición de estado no permitida para el documento. */
public class InvalidDocumentStateException extends RuntimeException {

    public InvalidDocumentStateException(String detail) {
        super(detail);
    }
}
