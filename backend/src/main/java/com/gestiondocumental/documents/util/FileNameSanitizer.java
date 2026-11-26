package com.gestiondocumental.documents.util;

import java.util.Locale;

/** Normaliza el nombre original antes de usarlo en la clave de S3. */
public final class FileNameSanitizer {

    private static final int MAX_LENGTH = 120;

    private FileNameSanitizer() {
    }

    public static String sanitize(String filename) {
        String name = filename == null ? "" : filename.replace('\\', '/');
        int separator = name.lastIndexOf('/');
        if (separator >= 0) {
            name = name.substring(separator + 1);
        }
        String clean = name.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._-]+", "_")
                .replaceAll("_+", "_");
        clean = clean.replaceAll("^_+", "");
        if (clean.isBlank()) {
            return "archivo";
        }
        return clean.length() > MAX_LENGTH ? clean.substring(clean.length() - MAX_LENGTH) : clean;
    }
}
