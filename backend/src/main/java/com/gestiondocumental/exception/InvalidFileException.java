package com.gestiondocumental.exception;

/** Archivo rechazado por extensión no permitida o por exceder el tamaño máximo. */
public class InvalidFileException extends RuntimeException {

    public enum Kind {
        INVALID_TYPE,
        TOO_LARGE
    }

    private final Kind kind;

    public InvalidFileException(Kind kind, String detail) {
        super(detail);
        this.kind = kind;
    }

    public Kind kind() {
        return kind;
    }
}
