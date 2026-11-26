package com.gestiondocumental.audit.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.gestiondocumental.audit.entity.DocumentAudit;

public interface DocumentAuditRepository extends JpaRepository<DocumentAudit, Long> {

    List<DocumentAudit> findByDocumentIdOrderByOccurredAtDesc(Long documentId);
}
