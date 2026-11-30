package com.gestiondocumental.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.localstack.LocalStackContainer;
import org.testcontainers.utility.DockerImageName;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gestiondocumental.documents.event.DocumentAuditEvent;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;

/** Flujo completo de Fase 4 contra PostgreSQL y S3 reales (§6.1). */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class AuditFlowIT {

    private static final String BUCKET = "gestion-documental-it";

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16")
            .withDatabaseName("gestion_documental_it")
            .withUsername("gestion_user")
            .withPassword("gestion_pass");

    @Container
    static final LocalStackContainer LOCALSTACK = new LocalStackContainer(
            DockerImageName.parse("localstack/localstack:4.13.1"))
            .withServices(LocalStackContainer.Service.S3);

    @Autowired
    private TestRestTemplate rest;
    @Autowired
    private ObjectMapper mapper;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private ApplicationEventPublisher publisher;
    @Autowired
    private PlatformTransactionManager transactionManager;

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("storage.s3.endpoint",
                () -> LOCALSTACK.getEndpointOverride(LocalStackContainer.Service.S3).toString());
        registry.add("storage.s3.public-endpoint",
                () -> LOCALSTACK.getEndpointOverride(LocalStackContainer.Service.S3).toString());
        registry.add("storage.s3.region", LOCALSTACK::getRegion);
        registry.add("storage.s3.bucket", () -> BUCKET);
        registry.add("storage.s3.access-key", LOCALSTACK::getAccessKey);
        registry.add("storage.s3.secret-key", LOCALSTACK::getSecretKey);
    }

    @BeforeAll
    static void createBucket() {
        try (S3Client client = S3Client.builder()
                .endpointOverride(URI.create(
                        LOCALSTACK.getEndpointOverride(LocalStackContainer.Service.S3).toString()))
                .region(Region.of(LOCALSTACK.getRegion()))
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(
                        LOCALSTACK.getAccessKey(), LOCALSTACK.getSecretKey())))
                .serviceConfiguration(
                        software.amazon.awssdk.services.s3.S3Configuration.builder()
                                .pathStyleAccessEnabled(true)
                                .build())
                .build()) {
            client.createBucket(CreateBucketRequest.builder().bucket(BUCKET).build());
        }
    }

    @Test
    void loginAndRbacFlowAreEnforced() throws Exception {
        String adminToken = login("admin@gestiondocumental.local", "Admin12345!");
        JsonNode createdUploader = createUser(adminToken, "Uploader", "ROLE_UPLOADER");
        JsonNode createdApprover = createUser(adminToken, "Approver", "ROLE_APPROVER");
        String uploaderEmail = createdUploader.get("email").asText();
        String uploaderToken = login(uploaderEmail, "Password123!");
        String approverToken = login(createdApprover.get("email").asText(), "Password123!");

        assertEquals(HttpStatus.UNAUTHORIZED,
                request(HttpMethod.GET, "/api/folders/tree", null, null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN,
                request(HttpMethod.GET, "/api/users", uploaderToken, null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN,
                request(HttpMethod.GET, "/api/audit", uploaderToken, null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN,
                request(HttpMethod.POST, "/api/folders", approverToken,
                        Map.of("name", "No permitido")).getStatusCode());

        assertEquals(HttpStatus.OK,
                request(HttpMethod.GET, "/api/users/reviewers", uploaderToken, null).getStatusCode());
        JsonNode me = body(request(HttpMethod.GET, "/api/auth/me", uploaderToken, null));
        assertEquals("ROLE_UPLOADER", me.get("role").asText());
        assertEquals(HttpStatus.OK,
                request(HttpMethod.GET, "/api/audit", adminToken, null).getStatusCode());
    }

    @Test
    void fullLifecycleRecordsEveryActionWithItsMetadata() throws Exception {
        String adminToken = login("admin@gestiondocumental.local", "Admin12345!");
        JsonNode approver = createUser(adminToken, "Approver", "ROLE_APPROVER");
        String uploaderToken = login(
                createUser(adminToken, "Uploader", "ROLE_UPLOADER").get("email").asText(),
                "Password123!");
        String approverToken = login(approver.get("email").asText(), "Password123!");
        JsonNode folder = createFolder(uploaderToken);
        JsonNode uploaded = uploadFirstVersion(uploaderToken, folder.get("id").asLong());
        long documentId = uploaded.get("id").asLong();
        assertEquals("contrato.pdf", uploaded.get("title").asText());

        assertStatus(HttpStatus.CREATED, request(HttpMethod.POST,
                "/api/documents/" + documentId + "/comments", uploaderToken,
                Map.of("comment", "Comentario inicial")));
        assertStatus(HttpStatus.OK, request(HttpMethod.POST,
                "/api/documents/" + documentId + "/send-to-review", uploaderToken,
                Map.of("reviewerId", approver.get("id").asLong(), "note", "Revisar cláusula 3")));
        assertTrue(body(request(HttpMethod.GET, "/api/documents/review-queue", approverToken, null))
                .toString().contains("\"id\":" + documentId));
        assertStatus(HttpStatus.OK, request(HttpMethod.POST,
                "/api/documents/" + documentId + "/return", approverToken,
                Map.of("comment", "Falta la cláusula 3")));
        uploadNewVersion(uploaderToken, documentId, "contrato-v2.pdf");
        assertStatus(HttpStatus.OK, request(HttpMethod.POST,
                "/api/documents/" + documentId + "/send-to-review", uploaderToken,
                Map.of("reviewerId", approver.get("id").asLong())));
        assertStatus(HttpStatus.OK, request(HttpMethod.POST,
                "/api/documents/" + documentId + "/approve", approverToken,
                Map.of("comment", "Aprobado")));

        JsonNode timeline = body(request(HttpMethod.GET,
                "/api/documents/" + documentId + "/audit", uploaderToken, null));
        List<String> actions = new ArrayList<>();
        Instant previous = Instant.MAX;
        for (JsonNode entry : timeline) {
            actions.add(entry.get("actionType").asText());
            Instant occurredAt = Instant.parse(entry.get("occurredAt").asText());
            assertTrue(!occurredAt.isAfter(previous), "El timeline debe estar ordenado DESC");
            previous = occurredAt;
        }
        for (String expected : List.of("UPLOAD", "COMMENT", "SENT_TO_REVIEW", "REJECTED",
                "COMMENT", "NEW_VERSION", "SENT_TO_REVIEW", "APPROVED", "COMMENT")) {
            assertTrue(actions.contains(expected), "Falta la acción " + expected + " en " + actions);
        }
        assertEquals(3, Collections.frequency(actions, "COMMENT"));
        assertEquals(2, Collections.frequency(actions, "SENT_TO_REVIEW"));

        JsonNode uploadEntry = findEntry(timeline, "UPLOAD");
        assertEquals("contrato.pdf", uploadEntry.get("metadata").get("original_filename").asText());
        JsonNode newVersionEntry = findEntry(timeline, "NEW_VERSION");
        assertEquals("contrato-v2.pdf",
                newVersionEntry.get("metadata").get("original_filename").asText());
        assertEquals(2, newVersionEntry.get("documentVersion").asInt());
        JsonNode rejected = findEntry(timeline, "REJECTED");
        assertEquals("Falta la cláusula 3", rejected.get("metadata").get("comment_text").asText());
        assertEquals("ROLE_APPROVER", rejected.get("userRole").asText());
        assertEquals("Aprobado",
                findEntry(timeline, "APPROVED").get("metadata").get("comment_text").asText());
        assertEquals(2, jdbc.queryForObject(
                "select count(*) from document_versions where document_id = ?", Integer.class,
                documentId));
    }

    @Test
    void softDeleteHidesTheDocumentFromListingsButKeepsItsTimeline() throws Exception {
        String adminToken = login("admin@gestiondocumental.local", "Admin12345!");
        JsonNode approver = createUser(adminToken, "Approver", "ROLE_APPROVER");
        String uploaderToken = login(
                createUser(adminToken, "Uploader", "ROLE_UPLOADER").get("email").asText(),
                "Password123!");
        String approverToken = login(approver.get("email").asText(), "Password123!");
        JsonNode folder = createFolder(uploaderToken);
        JsonNode uploaded = uploadFirstVersion(uploaderToken, folder.get("id").asLong());
        long documentId = uploaded.get("id").asLong();
        assertStatus(HttpStatus.OK, request(HttpMethod.POST,
                "/api/documents/" + documentId + "/send-to-review", uploaderToken,
                Map.of("reviewerId", approver.get("id").asLong())));
        assertStatus(HttpStatus.OK, request(HttpMethod.POST,
                "/api/documents/" + documentId + "/return", approverToken,
                Map.of("comment", "Ajustar el alcance")));

        assertEquals(HttpStatus.NO_CONTENT,
                request(HttpMethod.DELETE, "/api/documents/" + documentId, uploaderToken, null)
                        .getStatusCode());

        JsonNode listing = body(request(HttpMethod.GET,
                "/api/folders/" + folder.get("id").asLong() + "/documents", uploaderToken, null));
        assertEquals(0, listing.size());
        assertEquals(HttpStatus.NOT_FOUND,
                request(HttpMethod.GET, "/api/documents/" + documentId, uploaderToken, null)
                        .getStatusCode());
        JsonNode queue = body(request(HttpMethod.GET, "/api/documents/review-queue",
                approverToken, null));
        assertFalse(queue.toString().contains("\"id\":" + documentId));

        JsonNode timeline = body(request(HttpMethod.GET,
                "/api/documents/" + documentId + "/audit", uploaderToken, null));
        assertEquals("DELETED", timeline.get(0).get("actionType").asText());
        assertEquals("contrato.pdf", timeline.get(0).get("documentTitle").asText());
        assertEquals(folder.get("id").asLong(),
                timeline.get(0).get("metadata").get("folderId").asLong());
        assertNotNull(jdbc.queryForObject(
                "select deleted_at from documents where id = ?", Object.class, documentId));

        JsonNode global = body(request(HttpMethod.GET,
                "/api/audit?actionType=DELETED&page=0&size=10", adminToken, null));
        assertTrue(global.get("content").toString().contains("contrato.pdf"));
        assertEquals("DELETED", global.get("content").get(0).get("actionType").asText());
    }

    @Test
    void rollbackLeavesNoAuditRowAndTheTriggerBlocksAuditMutations() throws Exception {
        String adminToken = login("admin@gestiondocumental.local", "Admin12345!");
        long adminId = body(request(HttpMethod.GET, "/api/auth/me", adminToken, null))
                .get("id").asLong();
        String uploaderToken = login(
                createUser(adminToken, "Uploader", "ROLE_UPLOADER").get("email").asText(),
                "Password123!");
        JsonNode folder = createFolder(uploaderToken);
        uploadFirstVersion(uploaderToken, folder.get("id").asLong());
        long before = jdbc.queryForObject("select count(*) from document_audits", Long.class);

        new TransactionTemplate(transactionManager).execute(status -> {
            publisher.publishEvent(new DocumentAuditEvent(999999L, adminId, "ROLE_ADMIN", 1,
                    DocumentAuditEvent.Action.COMMENT, Map.of("comment_text", "No debe persistir")));
            status.setRollbackOnly();
            return null;
        });

        assertEquals(before, jdbc.queryForObject("select count(*) from document_audits", Long.class));

        long documentId = jdbc.queryForObject("select id from documents order by id limit 1",
                Long.class);
        jdbc.update("insert into document_audits(document_id, user_id, user_role, action_type, "
                        + "document_version, metadata) values (?, ?, 'ROLE_ADMIN', 'COMMENT', 1, '{}'::jsonb)",
                documentId, adminId);
        long auditId = jdbc.queryForObject("select max(id) from document_audits", Long.class);

        assertThrows(DataAccessException.class, () -> jdbc.update(
                "update document_audits set user_role = 'ROLE_X' where id = ?", auditId));
        assertThrows(DataAccessException.class, () -> jdbc.update(
                "delete from document_audits where id = ?", auditId));
        assertEquals(before + 1, jdbc.queryForObject("select count(*) from document_audits", Long.class));
    }

    private String login(String email, String password) throws Exception {
        ResponseEntity<String> response = request(HttpMethod.POST, "/api/auth/login", null,
                Map.of("identifier", email, "password", password));
        assertStatus(HttpStatus.OK, response);
        return body(response).get("accessToken").asText();
    }

    private JsonNode createUser(String adminToken, String prefix, String role) throws Exception {
        String email = prefix.toLowerCase() + "-" + UUID.randomUUID() + "@ejemplo.local";
        ResponseEntity<String> response = request(HttpMethod.POST, "/api/users", adminToken,
                Map.of("fullName", prefix, "email", email, "password", "Password123!",
                        "role", role));
        assertStatus(HttpStatus.CREATED, response);
        return body(response);
    }

    private JsonNode createFolder(String token) throws Exception {
        ResponseEntity<String> response = request(HttpMethod.POST, "/api/folders", token,
                Map.of("name", "Carpeta " + UUID.randomUUID()));
        assertStatus(HttpStatus.CREATED, response);
        return body(response);
    }

    private JsonNode uploadFirstVersion(String token, Long folderId) throws Exception {
        ByteArrayResource resource = new ByteArrayResource(
                "%PDF-1.4 contenido de prueba".getBytes(StandardCharsets.UTF_8)) {
            @Override
            public String getFilename() {
                return "contrato.pdf";
            }
        };
        MultiValueMap<String, Object> parts = new LinkedMultiValueMap<>();
        parts.add("folderId", folderId.toString());
        parts.add("files[]", resource);
        JsonNode response = assertStatus(HttpStatus.CREATED,
                exchangeMultipart("/api/documents", token, parts));
        return response.isArray() ? response.get(0) : response;
    }

    private JsonNode uploadNewVersion(String token, Long documentId, String filename)
            throws Exception {
        ByteArrayResource resource = new ByteArrayResource(
                "%PDF-1.4 versión dos".getBytes(StandardCharsets.UTF_8)) {
            @Override
            public String getFilename() {
                return filename;
            }
        };
        MultiValueMap<String, Object> parts = new LinkedMultiValueMap<>();
        parts.add("file", resource);
        return assertStatus(HttpStatus.CREATED, exchangeMultipart(
                "/api/documents/" + documentId + "/versions", token, parts));
    }

    private ResponseEntity<String> exchangeMultipart(String path, String token,
                                                      MultiValueMap<String, Object> parts) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        headers.setBearerAuth(token);
        return rest.exchange(path, HttpMethod.POST, new HttpEntity<>(parts, headers), String.class);
    }

    private ResponseEntity<String> request(HttpMethod method, String path, String token,
                                           Object payload) throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.setBearerAuth(token);
        }
        String json = payload == null ? null : mapper.writeValueAsString(payload);
        return rest.exchange(path, method, new HttpEntity<>(json, headers), String.class);
    }

    private JsonNode assertStatus(HttpStatus expected, ResponseEntity<String> response)
            throws Exception {
        assertEquals(expected, response.getStatusCode(),
                "Respuesta inesperada: " + response.getBody());
        return body(response);
    }

    private JsonNode body(ResponseEntity<String> response) throws Exception {
        return response.getBody() == null ? mapper.createObjectNode()
                : mapper.readTree(response.getBody());
    }

    private JsonNode findEntry(JsonNode timeline, String action) {
        for (JsonNode entry : timeline) {
            if (action.equals(entry.get("actionType").asText())) {
                return entry;
            }
        }
        throw new AssertionError("No hay entrada de auditoría para " + action);
    }
}
