package com.gestiondocumental.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;

import io.jsonwebtoken.Claims;

class JwtServiceTest {

    private static final String SECRET = "test-only-secret-with-at-least-32-bytes-length";

    private final JwtService jwtService = new JwtService(new JwtProperties(SECRET, 60));

    @Test
    void tokenContainsIdRoleAndTimeClaims() {
        User user = user(42L, Role.ROLE_APPROVER);

        String token = jwtService.generateToken(user);
        Claims claims = jwtService.getClaims(token);

        assertTrue(jwtService.isValid(token));
        assertEquals("42", claims.getSubject());
        assertEquals("ROLE_APPROVER", claims.get("role", String.class));
        assertNotNull(claims.getIssuedAt());
        assertNotNull(claims.getExpiration());
        assertEquals(3600L, jwtService.expiresIn());
    }

    @Test
    void tamperedTokenIsRejected() {
        String token = jwtService.generateToken(user(1L, Role.ROLE_ADMIN));

        assertFalse(jwtService.isValid(token + "tampered"));
    }

    @Test
    void expiredTokenIsRejected() {
        JwtService expiredService = new JwtService(new JwtProperties(SECRET, -1));

        String token = expiredService.generateToken(user(1L, Role.ROLE_UPLOADER));

        assertFalse(expiredService.isValid(token));
    }

    private User user(Long id, Role role) {
        User user = new User();
        user.setId(id);
        user.setEmail("user@ejemplo.local");
        user.setRole(role);
        return user;
    }
}
