package com.policybot.backend.service;

import com.policybot.backend.entity.Document;
import com.policybot.backend.repository.DocumentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Handles PDF validation, local filesystem storage, MySQL metadata CRUD,
 * and automatic RAG vector indexing in ChromaDB.
 */
@Slf4j
@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final PdfProcessingService pdfProcessingService;
    private final VectorStore vectorStore;
    private final Path uploadDir;

    public DocumentService(
            DocumentRepository documentRepository,
            PdfProcessingService pdfProcessingService,
            VectorStore vectorStore,
            @Value("${app.upload.dir:./uploads}") String uploadDirPath) {
        this.documentRepository = documentRepository;
        this.pdfProcessingService = pdfProcessingService;
        this.vectorStore = vectorStore;
        this.uploadDir = Paths.get(uploadDirPath).toAbsolutePath().normalize();
    }

    /**
     * Validates an uploaded PDF, saves it locally, records metadata in MySQL,
     * extracts page-numbered chunks, and indexes embeddings in ChromaDB.
     */
    public Document uploadDocument(MultipartFile file) {
        String cleanFilename = validatePdfFile(file);

        byte[] pdfBytes;
        try {
            pdfBytes = file.getBytes();
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Failed to read uploaded file", ex);
        }

        // Validate and extract PDF text before storing on disk or in MySQL
        List<PdfProcessingService.PageContent> pages = pdfProcessingService.extractPages(pdfBytes);

        Path targetPath = storeFileLocally(pdfBytes, cleanFilename);
        Document savedDocument = documentRepository.save(Document.builder()
                .filename(cleanFilename)
                .filePath(targetPath.toString())
                .status("UPLOADED")
                .uploadedAt(LocalDateTime.now())
                .build());

        try {
            List<org.springframework.ai.document.Document> chunks =
                    pdfProcessingService.buildChunks(pages, savedDocument.getId(), savedDocument.getFilename());
            vectorStore.add(chunks);

            savedDocument.setStatus("INDEXED");
            return documentRepository.save(savedDocument);
        } catch (Exception ex) {
            cleanupFailedUpload(savedDocument, targetPath);
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Document indexing failed. Ensure Ollama and ChromaDB are running.",
                    ex
            );
        }
    }

    /**
     * Returns all documents ordered from newest to oldest.
     */
    public List<Document> getAllDocuments() {
        return documentRepository.findAll(Sort.by(Sort.Direction.DESC, "uploadedAt"));
    }

    /**
     * Deletes a document record, removes its indexed chunks from ChromaDB,
     * and deletes its stored local file if present.
     */
    public void deleteDocument(Long id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Document not found with id: " + id
                ));

        try {
            vectorStore.delete(new FilterExpressionBuilder().eq("documentId", id).build());
        } catch (Exception ex) {
            log.warn("Could not remove vector embeddings for document id {}: {}", id, ex.getMessage());
        }

        if (document.getFilePath() != null && !document.getFilePath().isBlank()) {
            try {
                Files.deleteIfExists(Paths.get(document.getFilePath()));
            } catch (IOException ex) {
                throw new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Failed to delete local file for document id: " + id,
                        ex
                );
            }
        }

        documentRepository.delete(document);
    }

    private Path storeFileLocally(byte[] pdfBytes, String cleanFilename) {
        try {
            Files.createDirectories(uploadDir);
            String storedName = UUID.randomUUID() + "_" + cleanFilename;
            Path targetPath = uploadDir.resolve(storedName).normalize();

            if (!targetPath.startsWith(uploadDir)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path");
            }

            Files.write(targetPath, pdfBytes);
            return targetPath;
        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to store PDF file locally",
                    ex
            );
        }
    }

    private void cleanupFailedUpload(Document document, Path targetPath) {
        try {
            Files.deleteIfExists(targetPath);
        } catch (IOException cleanupEx) {
            log.warn("Failed to clean up local file {} after indexing failure", targetPath, cleanupEx);
        }
        try {
            documentRepository.delete(document);
        } catch (Exception cleanupEx) {
            log.warn("Failed to roll back document record {} after indexing failure", document.getId(), cleanupEx);
        }
    }

    private String validatePdfFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File must not be empty");
        }

        String rawFilename = file.getOriginalFilename();
        if (rawFilename == null || rawFilename.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filename is required");
        }

        String cleanFilename = StringUtils.cleanPath(Paths.get(rawFilename).getFileName().toString());
        if (!cleanFilename.toLowerCase().endsWith(".pdf")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PDF files are allowed");
        }

        String contentType = file.getContentType();
        if (contentType != null && !"application/pdf".equalsIgnoreCase(contentType)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid content type; expected application/pdf"
            );
        }

        return cleanFilename;
    }
}
