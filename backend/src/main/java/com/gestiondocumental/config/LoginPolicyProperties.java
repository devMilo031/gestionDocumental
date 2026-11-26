package com.gestiondocumental.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Umbral de intentos fallidos y duración del bloqueo temporal. */
@ConfigurationProperties(prefix = "security.login")
public record LoginPolicyProperties(int maxFailedAttempts, long lockMinutes) {

    public LoginPolicyProperties {
        if (maxFailedAttempts <= 0) {
            maxFailedAttempts = 5;
        }
        if (lockMinutes <= 0) {
            lockMinutes = 15;
        }
    }
}
