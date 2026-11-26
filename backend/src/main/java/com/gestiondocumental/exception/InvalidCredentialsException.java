package com.gestiondocumental.exception;

/** Mensaje genérico: no revela si el correo existe o qué dato falló. */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Credenciales inválidas");
    }
}
