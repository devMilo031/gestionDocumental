package com.gestiondocumental.exception;

public class AccountLockedException extends RuntimeException {

    public AccountLockedException() {
        super("La cuenta está bloqueada temporalmente");
    }
}
