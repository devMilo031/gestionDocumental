package com.gestiondocumental.users.mapper;

import com.gestiondocumental.users.dto.response.UserResponse;
import com.gestiondocumental.users.dto.response.UserSummary;
import com.gestiondocumental.users.entity.User;

/** Mapper estático: evita exponer entidades JPA desde los controladores. */
public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt());
    }

    public static UserSummary toSummary(User user) {
        return new UserSummary(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }
}
