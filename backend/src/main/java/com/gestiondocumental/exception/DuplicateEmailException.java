package com.gestiondocumental.exception;

public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException() {
        super("El correo ya se encuentra en uso");
    }
}
