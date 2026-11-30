package com.gestiondocumental.config;

import java.util.List;
import java.util.Locale;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Límites de carga y extensiones admitidas (prefijo {@code file}). */
@ConfigurationProperties(prefix = "file")
public record FileProperties(int maxSizeMb, List<String> allowedExtensions) {

    private static final List<String> DEFAULTS = List.of(".pdf", ".docx", ".xlsx");

    public FileProperties {
        if (maxSizeMb <= 0) {
            maxSizeMb = 20;
        }
        allowedExtensions = allowedExtensions == null || allowedExtensions.isEmpty()
                ? DEFAULTS : List.copyOf(allowedExtensions);
    }

    public long maxSizeBytes() {
        return (long) maxSizeMb * 1024L * 1024L;
    }

    public boolean isExtensionAllowed(String filename) {
        if (filename == null || filename.isBlank()) {
            return false;
        }
        String lower = filename.toLowerCase(Locale.ROOT);
        return allowedExtensions.stream()
                .map(extension -> extension.toLowerCase(Locale.ROOT))
                .map(extension -> extension.startsWith(".") ? extension : "." + extension)
                .anyMatch(lower::endsWith);
    }
}
