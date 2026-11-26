package com.gestiondocumental.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "security.jwt")
public record JwtProperties(String secret, long expirationMinutes) {

    public long expirationSeconds() {
        return expirationMinutes * 60;
    }
}
