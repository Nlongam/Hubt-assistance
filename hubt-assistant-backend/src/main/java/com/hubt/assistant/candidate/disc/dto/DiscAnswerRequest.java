package com.hubt.assistant.candidate.disc.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record DiscAnswerRequest(
        @NotNull UUID questionId,
        @NotNull UUID choiceId
) {}
