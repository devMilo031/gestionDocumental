package com.gestiondocumental.security;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final SecurityErrorResponse errorResponse;

    public RestAuthenticationEntryPoint(SecurityErrorResponse errorResponse) {
        this.errorResponse = errorResponse;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                         AuthenticationException authException) throws IOException {
        errorResponse.write(request, response, HttpStatus.UNAUTHORIZED,
                "AUTH_INVALID_CREDENTIALS", "No autorizado", "Credenciales inválidas");
    }
}
