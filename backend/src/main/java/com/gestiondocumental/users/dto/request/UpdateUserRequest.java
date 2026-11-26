package com.gestiondocumental.users.dto.request;

import com.gestiondocumental.users.entity.Role;

public record UpdateUserRequest(Role role, Boolean active) {
}
