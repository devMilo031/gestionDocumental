package com.gestiondocumental.documents.dto.response;

/** Contrato elegido para la descarga: HTTP 200 con URL presignada (no redirect 302). */
public record DownloadResponse(String url) {
}
