package com.hubt.assistant.candidate.portal.controller;

import com.hubt.assistant.common.security.CurrentUserResolver;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/candidate/profile-self")
public class CandidatePortalProfileController {

    private final JdbcTemplate jdbc;
    private final CurrentUserResolver currentUser;

    public CandidatePortalProfileController(
            JdbcTemplate jdbc,
            CurrentUserResolver currentUser
    ) {
        this.jdbc = jdbc;
        this.currentUser = currentUser;
    }

    @GetMapping
    public ResponseEntity<?> get(Authentication authentication) {
        UUID userId = currentUser.requireUserId(authentication);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", readProfile(userId)
        ));
    }

    @PutMapping
    @Transactional
    public ResponseEntity<?> update(
            Authentication authentication,
            @RequestBody Map<String, Object> body
    ) {
        UUID userId = currentUser.requireUserId(authentication);
        BigDecimal completion = completion(body);

        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM hubt.candidate_profiles WHERE user_id = ?",
                Integer.class,
                userId
        );

        if (count != null && count > 0) {
            jdbc.update("""
                    UPDATE hubt.candidate_profiles
                    SET candidate_code = ?,
                        identity_number = ?,
                        school_name = ?,
                        province_code = ?,
                        district_code = ?,
                        graduation_year = ?,
                        education_level = ?,
                        career_goal = ?,
                        preferred_study_location = ?,
                        profile_completion_percent = ?,
                        updated_at = NOW()
                    WHERE user_id = ?
                    """,
                    text(body.get("candidateCode")),
                    text(body.get("identityNumber")),
                    text(body.get("schoolName")),
                    text(body.get("provinceCode")),
                    text(body.get("districtCode")),
                    integer(body.get("graduationYear")),
                    text(body.get("educationLevel")),
                    text(body.get("careerGoal")),
                    text(body.get("preferredStudyLocation")),
                    completion,
                    userId
            );
        } else {
            jdbc.update("""
                    INSERT INTO hubt.candidate_profiles(
                        user_id,
                        candidate_code,
                        identity_number,
                        school_name,
                        province_code,
                        district_code,
                        graduation_year,
                        education_level,
                        career_goal,
                        preferred_study_location,
                        profile_completion_percent
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    userId,
                    text(body.get("candidateCode")),
                    text(body.get("identityNumber")),
                    text(body.get("schoolName")),
                    text(body.get("provinceCode")),
                    text(body.get("districtCode")),
                    integer(body.get("graduationYear")),
                    text(body.get("educationLevel")),
                    text(body.get("careerGoal")),
                    text(body.get("preferredStudyLocation")),
                    completion
            );
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", readProfile(userId)
        ));
    }

    private Map<String, Object> readProfile(UUID userId) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT id,
                       user_id AS "userId",
                       candidate_code AS "candidateCode",
                       identity_number AS "identityNumber",
                       school_name AS "schoolName",
                       province_code AS "provinceCode",
                       district_code AS "districtCode",
                       graduation_year AS "graduationYear",
                       education_level AS "educationLevel",
                       career_goal AS "careerGoal",
                       preferred_study_location AS "preferredStudyLocation",
                       profile_completion_percent AS "profileCompletionPercent",
                       created_at AS "createdAt",
                       updated_at AS "updatedAt"
                FROM hubt.candidate_profiles
                WHERE user_id = ?
                ORDER BY updated_at DESC
                LIMIT 1
                """, userId);

        if (!rows.isEmpty()) {
            return new LinkedHashMap<>(rows.get(0));
        }

        Map<String, Object> empty = new LinkedHashMap<>();
        empty.put("userId", userId);
        empty.put("candidateCode", null);
        empty.put("identityNumber", null);
        empty.put("schoolName", null);
        empty.put("provinceCode", null);
        empty.put("districtCode", null);
        empty.put("graduationYear", null);
        empty.put("educationLevel", "THPT");
        empty.put("careerGoal", null);
        empty.put("preferredStudyLocation", null);
        empty.put("profileCompletionPercent", BigDecimal.ZERO);
        return empty;
    }

    private BigDecimal completion(Map<String, Object> body) {
        String[] keys = {
                "candidateCode",
                "identityNumber",
                "schoolName",
                "provinceCode",
                "districtCode",
                "graduationYear",
                "educationLevel",
                "careerGoal",
                "preferredStudyLocation"
        };

        int filled = 0;
        for (String key : keys) {
            Object value = body.get(key);
            if (value != null && !String.valueOf(value).trim().isBlank()) {
                filled++;
            }
        }

        return BigDecimal.valueOf(filled)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(keys.length), 2, RoundingMode.HALF_UP);
    }

    private String text(Object value) {
        if (value == null) return null;
        String text = String.valueOf(value).trim();
        return text.isBlank() ? null : text;
    }

    private Integer integer(Object value) {
        if (value == null || String.valueOf(value).trim().isBlank()) return null;
        return Integer.valueOf(String.valueOf(value));
    }
}
