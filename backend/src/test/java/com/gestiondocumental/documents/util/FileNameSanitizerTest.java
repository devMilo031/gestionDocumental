package com.gestiondocumental.documents.util;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class FileNameSanitizerTest {

    @Test
    void stripsWindowsAndUnixPaths() {
        assertEquals("contrato.pdf", FileNameSanitizer.sanitize("C:\\Users\\ana\\Contrato.PDF"));
        assertEquals("contrato.pdf", FileNameSanitizer.sanitize("/tmp/upload/Contrato.PDF"));
    }

    @Test
    void lowercasesCollapsesSeparatorsAndRemovesLeadingUnderscores() {
        assertEquals("informe_final_v2.pdf_", FileNameSanitizer.sanitize("  Informe final  v2.pdf "));
        assertEquals("a-b_c.pdf", FileNameSanitizer.sanitize("___A-B  C.PDF"));
    }

    @Test
    void blankFilenameBecomesArchivo() {
        assertEquals("archivo", FileNameSanitizer.sanitize(null));
        assertEquals("archivo", FileNameSanitizer.sanitize("///"));
    }

    @Test
    void truncatesKeepingTheLast120Characters() {
        String longName = "a".repeat(130) + ".pdf";

        String sanitized = FileNameSanitizer.sanitize(longName);

        assertEquals(120, sanitized.length());
        assertEquals(longName.substring(longName.length() - 120), sanitized);
    }
}
