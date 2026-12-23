package com.hubt.assistant.chat.dto;

import jakarta.validation.constraints.*;

public record SendMessageRequest(
        @NotBlank @Size(max = 4000) String message,
        Boolean usePersonalContext
) {
    public SendMessageRequest(String message) {
        this(message, Boolean.TRUE);
    }
}
