package com.gestiondocumental.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

class FilePropertiesTest {

    @Test
    void acceptsOnlyConfiguredExtensionsIgnoringCaseAndOptionalLeadingDot() {
        FileProperties properties = new FileProperties(20, List.of("pdf", ".DOCX", "xlsx"));

        assertTrue(properties.isExtensionAllowed("Contrato.PDF"));
        assertTrue(properties.isExtensionAllowed("anexo.docx"));
        assertTrue(properties.isExtensionAllowed("planilla.xlsx"));
        assertFalse(properties.isExtensionAllowed("malware.exe"));
        assertFalse(properties.isExtensionAllowed("contrato.pdf.exe"));
    }

    @Test
    void rejectsBlankAndNullFilenames() {
        FileProperties properties = new FileProperties(20, List.of("pdf"));

        assertFalse(properties.isExtensionAllowed(null));
        assertFalse(properties.isExtensionAllowed("   "));
        assertFalse(properties.isExtensionAllowed("sin-extension"));
    }

    @Test
    void maxSizeBytesIsExpressedInMegabytes() {
        assertEquals(20L * 1024L * 1024L, new FileProperties(20, List.of("pdf")).maxSizeBytes());
        assertEquals(1L * 1024L * 1024L, new FileProperties(1, List.of("pdf")).maxSizeBytes());
    }

    @Test
    void invalidConfigurationFallsBackToSafeDefaults() {
        FileProperties properties = new FileProperties(0, List.of());

        assertEquals(20, properties.maxSizeMb());
        assertTrue(properties.isExtensionAllowed("documento.pdf"));
        assertTrue(properties.isExtensionAllowed("documento.docx"));
        assertTrue(properties.isExtensionAllowed("documento.xlsx"));
        assertFalse(properties.isExtensionAllowed("documento.txt"));
    }
}
