package com.policybot.backend.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Extracts page-numbered text from PDF files using Apache PDFBox
 * and splits pages into smaller token chunks with source metadata.
 */
@Service
public class PdfProcessingService {

    private final TokenTextSplitter textSplitter;

    public PdfProcessingService() {
        this.textSplitter = TokenTextSplitter.builder()
                .withChunkSize(500)
                .withMinChunkSizeChars(150)
                .withMinChunkLengthToEmbed(20)
                .withKeepSeparator(true)
                .build();
    }

    /**
     * Extracted text for a single PDF page (1-based page number).
     */
    public record PageContent(int pageNumber, String text) {
    }

    /**
     * Extracts readable text page by page from a PDF byte array.
     */
    public List<PageContent> extractPages(byte[] pdfBytes) {
        if (pdfBytes == null || pdfBytes.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PDF file must not be empty");
        }

        List<PageContent> pages = new ArrayList<>();
        try (PDDocument pdDocument = Loader.loadPDF(pdfBytes)) {
            if (pdDocument.isEncrypted()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Encrypted or password-protected PDF files are not supported"
                );
            }

            int totalPages = pdDocument.getNumberOfPages();
            PDFTextStripper stripper = new PDFTextStripper();

            for (int page = 1; page <= totalPages; page++) {
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                String rawText = stripper.getText(pdDocument);
                String normalized = normalizeWhitespace(rawText);
                if (!normalized.isBlank()) {
                    pages.add(new PageContent(page, normalized));
                }
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid or corrupted PDF file",
                    ex
            );
        }

        if (pages.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "PDF file contains no extractable text"
            );
        }

        return pages;
    }

    /**
     * Splits extracted page texts into Spring AI Document chunks with
     * documentId, filename, and pageNumber metadata preserved on each chunk.
     */
    public List<Document> buildChunks(List<PageContent> pages, Long documentId, String filename) {
        List<Document> pageDocuments = new ArrayList<>(pages.size());

        for (PageContent page : pages) {
            Map<String, Object> metadata = new HashMap<>();
            metadata.put("documentId", documentId);
            metadata.put("filename", filename);
            metadata.put("pageNumber", page.pageNumber());
            pageDocuments.add(new Document(page.text(), metadata));
        }

        return textSplitter.apply(pageDocuments);
    }

    private String normalizeWhitespace(String text) {
        if (text == null) {
            return "";
        }
        return text.replaceAll("[ \\t\\x0B\\f\\r]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }
}
