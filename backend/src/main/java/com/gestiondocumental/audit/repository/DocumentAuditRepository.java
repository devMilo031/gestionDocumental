package com.gestiondocumental.audit.repository;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.gestiondocumental.audit.entity.DocumentAudit;

public interface DocumentAuditRepository extends JpaRepository<DocumentAudit, Long>,
        JpaSpecificationExecutor<DocumentAudit> {

    List<DocumentAudit> findByDocumentIdOrderByOccurredAtDesc(Long documentId);

    /**
     * Filtros opcionales de la auditoría global. Se construye un Specification en lugar de
     * comparar parámetros nulos en JPQL: PostgreSQL no infiere el tipo de {@code ? is null}.
     */
    default Page<DocumentAudit> findFiltered(Long userId, String actionType, Instant from,
                                             Instant to, Pageable pageable) {
        Specification<DocumentAudit> specification = (root, query, cb) -> {
            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
            if (userId != null) {
                predicates.add(cb.equal(root.get("user").get("id"), userId));
            }
            if (actionType != null) {
                predicates.add(cb.equal(root.get("actionType"), actionType));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("occurredAt"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("occurredAt"), to));
            }
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
        return findAll(specification, pageable);
    }
}
