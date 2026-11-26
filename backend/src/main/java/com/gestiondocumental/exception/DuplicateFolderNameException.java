package com.gestiondocumental.exception;

/** Conflicto de nombre de carpeta dentro de un mismo nivel (HU-06, flujo alternativo 3a). */
public class DuplicateFolderNameException extends RuntimeException {

    public DuplicateFolderNameException() {
        super("Ya existe una carpeta con este nombre en esta ubicación");
    }
}
