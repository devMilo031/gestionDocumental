package com.gestiondocumental.security;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Valida el JWT y construye el SecurityContext. El rol se recarga desde BD en cada
 * petición (HU-07: el cambio de rol/estado del ADMIN tiene efecto inmediato).
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final SecurityErrorResponse errorResponse;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository,
                                   SecurityErrorResponse errorResponse) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.errorResponse = errorResponse;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return "/api/auth/login".equals(request.getServletPath());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authorization.substring("Bearer ".length()).trim();
        if (token.isEmpty() || !jwtService.isValid(token)) {
            unauthorized(request, response);
            return;
        }

        Long userId;
        try {
            userId = Long.valueOf(jwtService.getClaims(token).getSubject());
        } catch (RuntimeException ex) {
            unauthorized(request, response);
            return;
        }

        Optional<User> user = userRepository.findById(userId);
        if (user.isEmpty()) {
            unauthorized(request, response);
            return;
        }

        User current = user.get();
        if (!current.isActive()) {
            errorResponse.write(request, response, HttpStatus.FORBIDDEN,
                    "AUTH_ACCOUNT_DISABLED", "Cuenta deshabilitada", "La cuenta está deshabilitada");
            return;
        }
        if (current.getLockedUntil() != null && current.getLockedUntil().isAfter(Instant.now())) {
            errorResponse.write(request, response, HttpStatus.FORBIDDEN,
                    "AUTH_ACCOUNT_LOCKED", "Cuenta bloqueada", "La cuenta está bloqueada temporalmente");
            return;
        }

        String role = current.getRole().name();
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                org.springframework.security.core.userdetails.User.withUsername(current.getEmail())
                        .password("")
                        .authorities(new SimpleGrantedAuthority(role))
                        .build(),
                null,
                List.of(new SimpleGrantedAuthority(role)));
        SecurityContextHolder.getContext().setAuthentication(authentication);

        filterChain.doFilter(request, response);
    }

    private void unauthorized(HttpServletRequest request, HttpServletResponse response) throws IOException {
        errorResponse.write(request, response, HttpStatus.UNAUTHORIZED,
                "AUTH_INVALID_CREDENTIALS", "No autorizado", "Credenciales inválidas");
    }
}
