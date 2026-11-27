package com.gestiondocumental.exception;

/** La devolución para ajustes exige un comentario con el motivo. */
public class CommentRequiredException extends RuntimeException {

    public CommentRequiredException(String detail) {
        super(detail);
    }
}
