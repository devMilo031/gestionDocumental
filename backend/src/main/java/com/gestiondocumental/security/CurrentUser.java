package com.gestiondocumental.security;

import java.util.Optional;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.repository.UserRepository;

/**
 * Resuelve el usuario autenticado a partir del {@code Authentication} (el principal
 * usa el email como username). Nunca se confía en un userId enviado en el request.
 */
@Component
public class CurrentUser {

    /** Datos mínimos del usuario para los servicios; no es una entidad JPA. */
    public record Actor(Long id, String email, Role role) {
    }

    private final UserRepository userRepository;

    public CurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Actor require() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication.getAuthorities().isEmpty()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new AccessDeniedException("No hay un usuario autenticado");
        }

        String email = authentication.getName();
        Optional<Actor> actor = userRepository.findByEmailIgnoreCase(email)
                .map(user -> new Actor(user.getId(), user.getEmail(), user.getRole()));
        return actor.orElseThrow(() -> new ResourceNotFoundException("El usuario autenticado no existe"));
    }
}
