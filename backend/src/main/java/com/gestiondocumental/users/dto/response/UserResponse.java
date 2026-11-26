package com.gestiondocumental.users.dto.response;

import java.time.Instant;

import com.gestiondocumental.users.entity.Role;

/** Nunca incluye password_hash, failed_login_attempts ni locked_until. */
public record UserResponse(Long id, String fullName, String email, Role role, boolean active, Instant createdAt) {
}
