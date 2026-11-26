package com.gestiondocumental.users.entity;

/**
 * Roles exactos persistidos en BD y usados como authorities de Spring Security.
 * Spring añade el prefijo {@code ROLE_} al evaluar {@code hasRole('ADMIN')}.
 */
public enum Role {
    ROLE_ADMIN("Administrador"),
    ROLE_UPLOADER("Cargue y Organización"),
    ROLE_APPROVER("Revisión y Aprobación");

    private final String label;

    Role(String label) {
        this.label = label;
    }

    /** Etiqueta visible en la UI; "Revisión y Aprobación" no es un rol en código. */
    public String label() {
        return label;
    }
}
