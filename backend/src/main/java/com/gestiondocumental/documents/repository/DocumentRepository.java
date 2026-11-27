package com.gestiondocumental.documents.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.gestiondocumental.documents.entity.Document;
import com.gestiondocumental.documents.entity.DocumentStatus;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findByFolderIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long folderId);

    Optional<Document> findByIdAndDeletedAtIsNull(Long id);

    List<Document> findByDeletedAtIsNullAndStatusAndAssignedReviewerIdOrderByCreatedAtDesc(
            DocumentStatus status, Long assignedReviewerId);
}
