package com.gestiondocumental.users.dto.response;

import com.gestiondocumental.users.entity.Role;

public record UserSummary(Long id, String fullName, String email, Role role) {
}
