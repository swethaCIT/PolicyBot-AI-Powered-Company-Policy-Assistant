package com.policybot.backend.repository;

import com.policybot.backend.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for {@link Document} persistence operations.
 */
@Repository
public interface DocumentRepository extends JpaRepository<Document, Long> {
}
