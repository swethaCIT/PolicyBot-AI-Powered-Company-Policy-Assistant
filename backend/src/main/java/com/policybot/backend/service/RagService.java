package com.policybot.backend.service;

import com.policybot.backend.dto.ChatResponse;
import com.policybot.backend.dto.SourceReference;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Performs semantic retrieval against ChromaDB and grounded answer generation
 * using Ollama (Qwen2.5).
 */
@Slf4j
@Service
public class RagService {

    public static final String NO_RELEVANT_INFO_MESSAGE =
            "I could not find relevant information in the uploaded company policy documents to answer your question.";

    private static final String SYSTEM_PROMPT = """
            You are PolicyBot Assistant, an HR policy assistant.
            Answer the user's question ONLY using the provided company policy context below.
            Do NOT use outside knowledge, assumptions, or invent any policy details.
            If the provided context does not contain enough information to answer the question, respond strictly with:
            "I could not find relevant information in the uploaded company policy documents to answer your question."
            Keep your answer concise, accurate, and grounded in the context.
            """;

    private final VectorStore vectorStore;
    private final ChatClient chatClient;
    private final int topK;
    private final double similarityThreshold;

    public RagService(
            VectorStore vectorStore,
            ChatModel chatModel,
            @Value("${app.rag.top-k:5}") int topK,
            @Value("${app.rag.similarity-threshold:0.35}") double similarityThreshold) {
        this.vectorStore = vectorStore;
        this.chatClient = ChatClient.create(chatModel);
        this.topK = topK;
        this.similarityThreshold = similarityThreshold;
    }

    /**
     * Retrieves relevant policy chunks from ChromaDB and generates a grounded
     * answer with source filenames and page numbers.
     */
    public ChatResponse askQuestion(String question) {
        if (question == null || question.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Question must not be empty");
        }

        String trimmedQuestion = question.trim();
        List<Document> retrievedChunks;
        try {
            SearchRequest request = SearchRequest.builder()
                    .query(trimmedQuestion)
                    .topK(topK)
                    .similarityThreshold(similarityThreshold)
                    .build();
            retrievedChunks = vectorStore.similaritySearch(request);
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Failed to search policy documents. Ensure Ollama and ChromaDB are running.",
                    ex
            );
        }

        if (retrievedChunks == null || retrievedChunks.isEmpty()) {
            return ChatResponse.builder()
                    .answer(NO_RELEVANT_INFO_MESSAGE)
                    .sources(List.of())
                    .build();
        }

        String context = formatContext(retrievedChunks);
        String userPrompt = """
                Context:
                %s

                Question: %s
                """.formatted(context, trimmedQuestion);

        String answer;
        try {
            answer = chatClient.prompt()
                    .system(SYSTEM_PROMPT)
                    .user(userPrompt)
                    .call()
                    .content();
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Failed to generate answer from Ollama. Ensure Ollama and qwen2.5 are available.",
                    ex
            );
        }

        if (answer == null || answer.isBlank()) {
            return ChatResponse.builder()
                    .answer(NO_RELEVANT_INFO_MESSAGE)
                    .sources(List.of())
                    .build();
        }

        String cleanAnswer = answer.trim();
        if (cleanAnswer.contains(NO_RELEVANT_INFO_MESSAGE)) {
            return ChatResponse.builder()
                    .answer(NO_RELEVANT_INFO_MESSAGE)
                    .sources(List.of())
                    .build();
        }

        List<SourceReference> sources = extractUniqueSources(retrievedChunks);
        return ChatResponse.builder()
                .answer(cleanAnswer)
                .sources(sources)
                .build();
    }

    private String formatContext(List<Document> chunks) {
        return chunks.stream()
                .map(chunk -> {
                    String filename = String.valueOf(chunk.getMetadata().getOrDefault("filename", "Unknown"));
                    Object pageObj = chunk.getMetadata().get("pageNumber");
                    String pageLabel = pageObj != null ? String.valueOf(pageObj) : "?";
                    return "[Source: %s, Page %s]%n%s".formatted(filename, pageLabel, chunk.getText());
                })
                .collect(Collectors.joining("\n\n---\n\n"));
    }

    private List<SourceReference> extractUniqueSources(List<Document> chunks) {
        Map<String, SourceReference> unique = new LinkedHashMap<>();

        for (Document chunk : chunks) {
            Map<String, Object> metadata = chunk.getMetadata();
            Long documentId = toLong(metadata.get("documentId"));
            String filename = metadata.get("filename") != null ? String.valueOf(metadata.get("filename")) : "Unknown";
            Integer pageNumber = toInteger(metadata.get("pageNumber"));

            String key = documentId + ":" + filename + ":" + pageNumber;
            unique.putIfAbsent(key, SourceReference.builder()
                    .documentId(documentId)
                    .filename(filename)
                    .pageNumber(pageNumber)
                    .build());
        }

        return new ArrayList<>(unique.values());
    }

    private Long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        if (value != null) {
            try {
                return Long.parseLong(value.toString());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private Integer toInteger(Object value) {
        if (value instanceof Number number) {
            return number.intValue();
        }
        if (value != null) {
            try {
                return Integer.parseInt(value.toString());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}
