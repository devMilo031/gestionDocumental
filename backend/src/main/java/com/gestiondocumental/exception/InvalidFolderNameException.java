package com.gestiondocumental.exception;

/** Nombre de carpeta vacío o demasiado largo; se traduce a 400 VALIDATION_ERROR. */
public class InvalidFolderNameException extends RuntimeException {

    public InvalidFolderNameException(String detail) {
        super(detail);
    }
}
