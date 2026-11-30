package com.gestiondocumental.audit;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.InputStream;
import java.lang.annotation.Annotation;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** HU-05: document_audits solo admite inserciones; la API no expone escrituras. */
class AuditImmutabilityTest {

    private static final Set<Class<? extends Annotation>> WRITE_MAPPINGS =
            Set.of(PostMapping.class, PutMapping.class, PatchMapping.class, DeleteMapping.class);

    @Test
    void flywayTriggerRejectsAuditUpdatesAndDeletes() throws Exception {
        String sql;
        try (InputStream stream = getClass().getResourceAsStream(
                "/db/migration/V6__create_document_audits.sql")) {
            sql = new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        }

        assertTrue(sql.contains("BEFORE UPDATE OR DELETE ON document_audits"));
        assertTrue(sql.contains("RAISE EXCEPTION 'document_audits is append-only'"));
        assertFalse(sql.contains("ON CONFLICT"), "no debe haber upsert sobre la bitácora");
    }

    @Test
    void noControllerExposesWriteOperationsOnAuditResources() throws Exception {
        ClassPathScanningCandidateComponentProvider scanner =
                new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(RestController.class));

        List<String> offenders = new java.util.ArrayList<>();
        for (BeanDefinition definition :
                scanner.findCandidateComponents("com.gestiondocumental")) {
            Class<?> controller = Class.forName(definition.getBeanClassName());
            String basePath = controller.isAnnotationPresent(RequestMapping.class)
                    ? Arrays.toString(controller.getAnnotation(RequestMapping.class).value()) : "";
            for (Method method : controller.getDeclaredMethods()) {
                for (Annotation annotation : method.getAnnotations()) {
                    if (!WRITE_MAPPINGS.contains(annotation.annotationType())) {
                        continue;
                    }
                    String methodPath = pathsOf(annotation);
                    if (basePath.contains("audit") || methodPath.contains("audit")) {
                        offenders.add(controller.getSimpleName() + "." + method.getName());
                    }
                }
            }
        }

        assertTrue(offenders.isEmpty(), () -> "Endpoints de escritura sobre auditoría: " + offenders);
    }

    private String pathsOf(Annotation annotation) {
        if (annotation instanceof DeleteMapping mapping) {
            return Arrays.toString(mapping.value());
        }
        if (annotation instanceof PostMapping mapping) {
            return Arrays.toString(mapping.value());
        }
        if (annotation instanceof PutMapping mapping) {
            return Arrays.toString(mapping.value());
        }
        if (annotation instanceof PatchMapping mapping) {
            return Arrays.toString(mapping.value());
        }
        return "";
    }
}
