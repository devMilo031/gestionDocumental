package com.gestiondocumental.auth.dto.response;

import com.gestiondocumental.users.dto.response.UserSummary;

public record LoginResponse(String accessToken, String tokenType, long expiresIn, UserSummary user) {
}
