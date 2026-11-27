package com.gestiondocumental.documents.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.gestiondocumental.documents.entity.DocumentComment;

public interface DocumentCommentRepository extends JpaRepository<DocumentComment, Long> {

    List<DocumentComment> findByDocumentIdOrderByCreatedAtDesc(Long documentId);
}
