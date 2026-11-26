package com.gestiondocumental.exception;

public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String detail) {
        super(detail);
    }

    public ResourceNotFoundException() {
        super("El recurso solicitado no existe");
    }
}
