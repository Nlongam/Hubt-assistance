package com.hubt.assistant.identity.profile.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;

public record UpdateCandidateAcademicProfileRequest(

        @DecimalMin("0.0")
        @DecimalMax("10.0")
        BigDecimal mathScore,

        @DecimalMin("0.0")
        @DecimalMax("10.0")
        BigDecimal literatureScore,

        @DecimalMin("0.0")
        @DecimalMax("10.0")
        BigDecimal foreignLanguageScore,

        @DecimalMin("0.0") @DecimalMax("10.0")
        BigDecimal physicsScore,

        @DecimalMin("0.0") @DecimalMax("10.0")
        BigDecimal chemistryScore,

        @DecimalMin("0.0")
        @DecimalMax("10.0")
        BigDecimal naturalScienceScore,

        @DecimalMin("0.0")
        @DecimalMax("10.0")
        BigDecimal socialScienceScore,

        @DecimalMin("0.0")
        @DecimalMax("10.0")
        BigDecimal technologyScore,

        @DecimalMin("0.0")
        @DecimalMax("10.0")
        BigDecimal averageScore

) {
}