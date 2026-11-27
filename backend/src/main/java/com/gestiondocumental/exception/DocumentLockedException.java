package com.gestiondocumental.exception;

/** El documento está en un estado que bloquea edición, borrado o nuevas versiones. */
public class DocumentLockedException extends RuntimeException {

    public DocumentLockedException(String detail) {
        super(detail);
    }
}
