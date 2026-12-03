package com.policybot.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request payload for POST /api/chat/ask.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatRequest {

    private String question;
}
