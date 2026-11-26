package com.gestiondocumental.documents.storage;

import java.io.InputStream;
import java.time.Duration;

/** Abstracción del almacenamiento de binarios para poder testear sin S3. */
public interface FileStorageService {

    String put(InputStream in, String key, String contentType);

    String presignedGetUrl(String key, Duration ttl);

    void delete(String key);
}
