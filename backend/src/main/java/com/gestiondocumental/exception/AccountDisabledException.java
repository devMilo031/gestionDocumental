package com.gestiondocumental.exception;

public class AccountDisabledException extends RuntimeException {

    public AccountDisabledException() {
        super("La cuenta está deshabilitada");
    }
}
