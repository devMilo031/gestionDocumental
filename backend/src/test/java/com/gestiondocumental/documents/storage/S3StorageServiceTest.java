package com.gestiondocumental.documents.storage;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicBoolean;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.gestiondocumental.config.S3Properties;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

@ExtendWith(MockitoExtension.class)
class S3StorageServiceTest {

    private static final String KEY = "documents/21/18/v1/contrato.pdf";

    @Mock
    private S3Client s3Client;
    @Mock
    private S3Presigner s3Presigner;

    private S3StorageService storage;

    @BeforeEach
    void setUp() {
        S3Properties properties = new S3Properties(
                "http://localhost:4566", "http://public:4566", "us-east-1",
                "gestion-documental-test", "test", "test");
        storage = new S3StorageService(s3Client, s3Presigner, properties);
    }

    @Test
    void putUploadsTheStreamWithBucketKeyContentTypeAndLengthAndClosesIt() {
        byte[] content = "PDF de prueba".getBytes(StandardCharsets.UTF_8);
        AtomicBoolean closed = new AtomicBoolean(false);
        InputStream input = new ByteArrayInputStream(content) {
            @Override
            public void close() {
                closed.set(true);
            }
        };

        String key = storage.put(input, KEY, "application/pdf");

        assertEquals(KEY, key);
        ArgumentCaptor<PutObjectRequest> requestCaptor = ArgumentCaptor.forClass(PutObjectRequest.class);
        ArgumentCaptor<RequestBody> bodyCaptor = ArgumentCaptor.forClass(RequestBody.class);
        verify(s3Client).putObject(requestCaptor.capture(), bodyCaptor.capture());
        PutObjectRequest request = requestCaptor.getValue();
        assertEquals("gestion-documental-test", request.bucket());
        assertEquals(KEY, request.key());
        assertEquals("application/pdf", request.contentType());
        assertEquals(content.length, request.contentLength());
        assertEquals(content.length, bodyCaptor.getValue().contentLength());
        assertTrue(closed.get());
    }

    @Test
    void putWrapsReadFailuresInIllegalStateException() throws IOException {
        InputStream input = mock(InputStream.class);
        when(input.readAllBytes()).thenThrow(new IOException("disco roto"));

        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> storage.put(input, KEY, "application/pdf"));

        assertEquals("No se pudo leer el contenido del archivo", error.getMessage());
        assertInstanceOf(IOException.class, error.getCause());
        verify(input).close();
    }

    @Test
    void presignedGetUrlUsesTheConfiguredBucketKeyAndRequestedTtl() throws Exception {
        PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
        when(presigned.url()).thenReturn(new URL("http://public:4566/signed?x=1"));
        when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);

        String url = storage.presignedGetUrl(KEY, Duration.ofMinutes(15));

        assertEquals("http://public:4566/signed?x=1", url);
        ArgumentCaptor<GetObjectPresignRequest> captor =
                ArgumentCaptor.forClass(GetObjectPresignRequest.class);
        verify(s3Presigner).presignGetObject(captor.capture());
        GetObjectPresignRequest request = captor.getValue();
        assertEquals(Duration.ofMinutes(15), request.signatureDuration());
        assertEquals("gestion-documental-test", request.getObjectRequest().bucket());
        assertEquals(KEY, request.getObjectRequest().key());
    }

    @Test
    void deleteSendsTheKeyToTheConfiguredBucket() {
        storage.delete(KEY);

        ArgumentCaptor<DeleteObjectRequest> captor = ArgumentCaptor.forClass(DeleteObjectRequest.class);
        verify(s3Client).deleteObject(captor.capture());
        assertEquals("gestion-documental-test", captor.getValue().bucket());
        assertEquals(KEY, captor.getValue().key());
    }

    @Test
    void publicEndpointIsTheConfiguredPublicEndpoint() {
        assertEquals(URI.create("http://public:4566"), storage.publicEndpoint());
    }
}
