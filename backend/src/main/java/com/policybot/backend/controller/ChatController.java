package com.policybot.backend.controller;

import com.policybot.backend.dto.ChatRequest;
import com.policybot.backend.dto.ChatResponse;
import com.policybot.backend.service.RagService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoint for asking policy questions using RAG.
 */
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final RagService ragService;

    @PostMapping("/ask")
    public ResponseEntity<ChatResponse> askQuestion(@RequestBody(required = false) ChatRequest request) {
        String question = request != null ? request.getQuestion() : null;
        return ResponseEntity.ok(ragService.askQuestion(question));
    }
}
