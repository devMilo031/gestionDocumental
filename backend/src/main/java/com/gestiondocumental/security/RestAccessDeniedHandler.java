package com.gestiondocumental.security;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {

    private final SecurityErrorResponse errorResponse;

    public RestAccessDeniedHandler(SecurityErrorResponse errorResponse) {
        this.errorResponse = errorResponse;
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
                       AccessDeniedException accessDeniedException) throws IOException {
        errorResponse.write(request, response, HttpStatus.FORBIDDEN,
                "ACCESS_DENIED", "Acceso denegado", "No tienes permisos para realizar esta operación");
    }
}
