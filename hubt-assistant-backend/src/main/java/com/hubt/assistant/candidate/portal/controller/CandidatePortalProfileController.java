package com.hubt.assistant.candidate.portal.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hubt.assistant.common.exception.BusinessException;
import com.hubt.assistant.common.security.CurrentUserResolver;
import com.hubt.assistant.identity.profile.service.CandidateCodeGenerator;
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
import java.sql.Date;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/v1/candidate/profile-self")
public class CandidatePortalProfileController {

    private static final Set<String> VALID_GENDERS = Set.of("MALE", "FEMALE", "OTHER", "UNDISCLOSED");
    private static final Set<String> VALID_PRIORITY_AREAS = Set.of("KV1", "KV2_NT", "KV2", "KV3");
    private static final Set<String> VALID_PRIORITY_OBJECTS = Set.of("NONE", "UT1", "UT2");
    private static final Set<String> VALID_METHODS = Set.of("100", "200", "402", "405", "406");
    private static final Set<String> VALID_BUDGETS = Set.of("UNDER_8M", "8M_TO_12M", "12M_TO_20M", "FLEXIBLE");
    private static final Set<String> VALID_RANKS = Set.of("GIOI", "KHA", "TRUNG_BINH");
    private static final Set<String> VALID_ORIENTATIONS = Set.of(
            "PRACTICAL_BUSINESS", "TECH_ENGINEERING", "HEALTH_CARE",
            "LANGUAGE_TOURISM", "LAW_PUBLIC", "CREATIVE_DESIGN", "UNDECIDED"
    );
    private static final Set<String> VALID_RELATIONSHIPS = Set.of("FATHER", "MOTHER", "GUARDIAN", "OTHER");

    private final JdbcTemplate jdbc;
    private final CurrentUserResolver currentUser;
    private final CandidateCodeGenerator codeGenerator;
    private final ObjectMapper objectMapper;

    public CandidatePortalProfileController(
            JdbcTemplate jdbc,
            CurrentUserResolver currentUser,
            CandidateCodeGenerator codeGenerator,
            ObjectMapper objectMapper
    ) {
        this.jdbc = jdbc;
        this.currentUser = currentUser;
        this.codeGenerator = codeGenerator;
        this.objectMapper = objectMapper;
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
        List<String> roles = userRoles(userId);
        boolean isParent = roles.contains("PARENT") && !roles.contains("CANDIDATE");

        // 1. Update core user contact fields
        String fullName = text(body.get("fullName"));
        String phone = normalizePhone(text(body.get("phone")));
        LocalDate dob = parseDate(body.get("dateOfBirth"));
        String gender = validateOptionalEnum(text(body.get("gender")), VALID_GENDERS, "Giới tính không hợp lệ.");

        if (phone != null) {
            Integer conflict = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM hubt.users WHERE phone = ? AND id <> ?",
                    Integer.class, phone, userId
            );
            if (conflict != null && conflict > 0) {
                throw new BusinessException("PHONE_ALREADY_EXISTS", "Số điện thoại đã được sử dụng bởi tài khoản khác.");
            }
        }

        if (fullName != null) {
            jdbc.update("""
                    UPDATE hubt.users
                    SET full_name = ?,
                        phone = ?,
                        date_of_birth = COALESCE(?, date_of_birth),
                        gender = COALESCE(?, gender),
                        updated_at = NOW()
                    WHERE id = ?
                    """, fullName, phone, dob == null ? null : Date.valueOf(dob), gender, userId);
        } else if (body.containsKey("phone") || body.containsKey("dateOfBirth") || body.containsKey("gender")) {
            jdbc.update("""
                    UPDATE hubt.users
                    SET phone = CASE WHEN ? THEN ? ELSE phone END,
                        date_of_birth = CASE WHEN ? THEN ? ELSE date_of_birth END,
                        gender = CASE WHEN ? THEN ? ELSE gender END,
                        updated_at = NOW()
                    WHERE id = ?
                    """,
                    body.containsKey("phone"), phone,
                    body.containsKey("dateOfBirth"), dob == null ? null : Date.valueOf(dob),
                    body.containsKey("gender"), gender,
                    userId
            );
        }

        // 2. Validate & normalize HUBT standard admission dossier fields
        String identityNumber = normalizeIdentity(text(body.get("identityNumber")));
        if (identityNumber != null) {
            Integer idConflict = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM hubt.candidate_profiles WHERE identity_number = ? AND user_id <> ?",
                    Integer.class, identityNumber, userId
            );
            if (idConflict != null && idConflict > 0) {
                throw new BusinessException("IDENTITY_NUMBER_ALREADY_EXISTS", "Số CCCD/CMND đã được sử dụng.");
            }
        }

        String priorityArea = validateOptionalEnum(text(body.get("priorityArea")), VALID_PRIORITY_AREAS, "Khu vực ưu tiên không hợp lệ.");
        String priorityObject = validateOptionalEnum(text(body.get("priorityObject")), VALID_PRIORITY_OBJECTS, "Đối tượng ưu tiên không hợp lệ.");
        String preferredMethod = validateOptionalEnum(text(body.get("preferredAdmissionMethod")), VALID_METHODS, "Phương thức xét tuyển không hợp lệ.");
        String preferredCombo = text(body.get("preferredCombination"));
        if (preferredCombo != null) preferredCombo = preferredCombo.toUpperCase(Locale.ROOT);
        String tuitionBudget = validateOptionalEnum(text(body.get("tuitionBudgetTier")), VALID_BUDGETS, "Mức ngân sách học phí không hợp lệ.");
        String academicRank = validateOptionalEnum(text(body.get("academicConductRank")), VALID_RANKS, "Xếp loại học lực lớp 12 không hợp lệ.");
        String orientation = validateOptionalEnum(text(body.get("hubtOrientation")), VALID_ORIENTATIONS, "Định hướng ngành học không hợp lệ.");
        String parentPhone = normalizePhone(text(body.get("parentPhone")));
        String checklistJson = serializeChecklist(body.get("admissionChecklist"));

        String existingCode = existingCandidateCode(userId);
        String candidateCode = text(body.get("candidateCode"));
        if (candidateCode == null) {
            candidateCode = existingCode != null ? existingCode : codeGenerator.generate();
        }

        BigDecimal completion = computeCompletion(body, isParent);

        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM hubt.candidate_profiles WHERE user_id = ?",
                Integer.class, userId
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
                        priority_area = ?,
                        priority_object = ?,
                        preferred_admission_method = ?,
                        preferred_combination = ?,
                        tuition_budget_tier = ?,
                        academic_conduct_rank = ?,
                        hubt_orientation = ?,
                        parent_name = ?,
                        parent_phone = ?,
                        admission_checklist_json = CAST(? AS jsonb),
                        profile_completion_percent = ?,
                        updated_at = NOW()
                    WHERE user_id = ?
                    """,
                    candidateCode,
                    identityNumber,
                    text(body.get("schoolName")),
                    text(body.get("provinceCode")),
                    text(body.get("districtCode")),
                    integer(body.get("graduationYear")),
                    defaultStr(text(body.get("educationLevel")), "THPT"),
                    text(body.get("careerGoal")),
                    defaultStr(text(body.get("preferredStudyLocation")), "Hà Nội"),
                    defaultStr(priorityArea, "KV3"),
                    defaultStr(priorityObject, "NONE"),
                    defaultStr(preferredMethod, "100"),
                    defaultStr(preferredCombo, "AUTO"),
                    defaultStr(tuitionBudget, "8M_TO_12M"),
                    defaultStr(academicRank, "KHA"),
                    defaultStr(orientation, "UNDECIDED"),
                    text(body.get("parentName")),
                    parentPhone,
                    checklistJson,
                    completion,
                    userId
            );
        } else {
            jdbc.update("""
                    INSERT INTO hubt.candidate_profiles(
                        user_id, candidate_code, identity_number, school_name, province_code, district_code,
                        graduation_year, education_level, career_goal, preferred_study_location,
                        priority_area, priority_object, preferred_admission_method, preferred_combination,
                        tuition_budget_tier, academic_conduct_rank, hubt_orientation,
                        parent_name, parent_phone, admission_checklist_json, profile_completion_percent
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS jsonb), ?)
                    """,
                    userId,
                    candidateCode,
                    identityNumber,
                    text(body.get("schoolName")),
                    text(body.get("provinceCode")),
                    text(body.get("districtCode")),
                    integer(body.get("graduationYear")),
                    defaultStr(text(body.get("educationLevel")), "THPT"),
                    text(body.get("careerGoal")),
                    defaultStr(text(body.get("preferredStudyLocation")), "Hà Nội"),
                    defaultStr(priorityArea, "KV3"),
                    defaultStr(priorityObject, "NONE"),
                    defaultStr(preferredMethod, "100"),
                    defaultStr(preferredCombo, "AUTO"),
                    defaultStr(tuitionBudget, "8M_TO_12M"),
                    defaultStr(academicRank, "KHA"),
                    defaultStr(orientation, "UNDECIDED"),
                    text(body.get("parentName")),
                    parentPhone,
                    checklistJson,
                    completion
            );
        }

        // 3. Update parent profile & optional student link if PARENT role
        if (isParent) {
            String rel = validateOptionalEnum(text(body.get("relationship")), VALID_RELATIONSHIPS, "Mối quan hệ phụ huynh không hợp lệ.");
            jdbc.update("""
                    INSERT INTO hubt.parent_profiles(user_id, occupation, workplace, contact_address, relationship, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, NOW(), NOW())
                    ON CONFLICT (user_id) DO UPDATE SET
                        occupation = EXCLUDED.occupation,
                        workplace = EXCLUDED.workplace,
                        contact_address = EXCLUDED.contact_address,
                        relationship = COALESCE(EXCLUDED.relationship, hubt.parent_profiles.relationship),
                        updated_at = NOW()
                    """,
                    userId,
                    text(body.get("occupation")),
                    text(body.get("workplace")),
                    text(body.get("contactAddress")),
                    defaultStr(rel, "GUARDIAN")
            );

            String linkedCode = text(body.get("linkedCandidateCode"));
            if (linkedCode != null) {
                List<UUID> matched = jdbc.queryForList(
                        "SELECT user_id FROM hubt.candidate_profiles WHERE UPPER(candidate_code) = UPPER(?) AND user_id <> ? LIMIT 1",
                        UUID.class, linkedCode, userId
                );
                if (matched.isEmpty()) {
                    throw new BusinessException("CANDIDATE_CODE_NOT_FOUND", "Không tìm thấy mã thí sinh " + linkedCode + " trong hệ thống.");
                }
                String linkRel = defaultStr(rel, "GUARDIAN");
                jdbc.update("""
                        INSERT INTO hubt.parent_candidate_links(parent_user_id, candidate_user_id, relationship, verification_status, approved_by_candidate)
                        VALUES (?, ?, CAST(? AS hubt.relationship_type), CAST('VERIFIED' AS hubt.verification_status), TRUE)
                        ON CONFLICT (parent_user_id, candidate_user_id) DO UPDATE SET
                            relationship = EXCLUDED.relationship
                        """, userId, matched.get(0), linkRel);
            }
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", readProfile(userId)
        ));
    }

    private Map<String, Object> readProfile(UUID userId) {
        List<String> roles = userRoles(userId);
        boolean isParent = roles.contains("PARENT") && !roles.contains("CANDIDATE");

        Map<String, Object> userRow = jdbc.queryForList("""
                SELECT id, full_name AS "fullName", email::text AS email, phone,
                       date_of_birth AS "dateOfBirth", gender
                FROM hubt.users WHERE id = ? LIMIT 1
                """, userId).stream().findFirst().orElse(Map.of());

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
                       priority_area AS "priorityArea",
                       priority_object AS "priorityObject",
                       preferred_admission_method AS "preferredAdmissionMethod",
                       preferred_combination AS "preferredCombination",
                       tuition_budget_tier AS "tuitionBudgetTier",
                       academic_conduct_rank AS "academicConductRank",
                       hubt_orientation AS "hubtOrientation",
                       parent_name AS "parentName",
                       parent_phone AS "parentPhone",
                       admission_checklist_json::text AS "admissionChecklistJson",
                       profile_completion_percent AS "profileCompletionPercent",
                       created_at AS "createdAt",
                       updated_at AS "updatedAt"
                FROM hubt.candidate_profiles
                WHERE user_id = ?
                ORDER BY updated_at DESC
                LIMIT 1
                """, userId);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("userId", userId);
        out.put("roles", roles);
        out.put("accountRole", isParent ? "PARENT" : "CANDIDATE");
        out.put("fullName", userRow.get("fullName"));
        out.put("email", userRow.get("email"));
        out.put("phone", userRow.get("phone"));
        out.put("dateOfBirth", userRow.get("dateOfBirth") == null ? "" : userRow.get("dateOfBirth").toString());
        out.put("gender", userRow.get("gender") == null ? "UNDISCLOSED" : userRow.get("gender"));

        if (!rows.isEmpty()) {
            Map<String, Object> p = rows.get(0);
            out.putAll(p);
            out.remove("admissionChecklistJson");
            out.put("admissionChecklist", parseChecklist(p.get("admissionChecklistJson")));
        } else {
            out.put("candidateCode", null);
            out.put("identityNumber", null);
            out.put("schoolName", null);
            out.put("provinceCode", null);
            out.put("districtCode", null);
            out.put("graduationYear", 2026);
            out.put("educationLevel", "THPT");
            out.put("careerGoal", null);
            out.put("preferredStudyLocation", "Hà Nội");
            out.put("priorityArea", "KV3");
            out.put("priorityObject", "NONE");
            out.put("preferredAdmissionMethod", "100");
            out.put("preferredCombination", "AUTO");
            out.put("tuitionBudgetTier", "8M_TO_12M");
            out.put("academicConductRank", "KHA");
            out.put("hubtOrientation", "UNDECIDED");
            out.put("parentName", null);
            out.put("parentPhone", null);
            out.put("admissionChecklist", Map.of());
            out.put("profileCompletionPercent", BigDecimal.ZERO);
        }

        // Fill defaults for null HUBT standard fields
        out.putIfAbsent("priorityArea", "KV3");
        if (out.get("priorityArea") == null) out.put("priorityArea", "KV3");
        if (out.get("priorityObject") == null) out.put("priorityObject", "NONE");
        if (out.get("preferredAdmissionMethod") == null) out.put("preferredAdmissionMethod", "100");
        if (out.get("preferredCombination") == null) out.put("preferredCombination", "AUTO");
        if (out.get("tuitionBudgetTier") == null) out.put("tuitionBudgetTier", "8M_TO_12M");
        if (out.get("academicConductRank") == null) out.put("academicConductRank", "KHA");
        if (out.get("hubtOrientation") == null) out.put("hubtOrientation", "UNDECIDED");
        if (out.get("educationLevel") == null) out.put("educationLevel", "THPT");

        out.put("priorityBonus", computePriorityBonus(
                String.valueOf(out.get("priorityArea")),
                String.valueOf(out.get("priorityObject"))
        ));

        if (isParent) {
            jdbc.queryForList("""
                    SELECT occupation, workplace, contact_address AS "contactAddress", relationship
                    FROM hubt.parent_profiles WHERE user_id = ? LIMIT 1
                    """, userId).stream().findFirst().ifPresent(out::putAll);

            jdbc.queryForList("""
                    SELECT cp.candidate_code AS "linkedCandidateCode", u.full_name AS "linkedCandidateName"
                    FROM hubt.parent_candidate_links pcl
                    JOIN hubt.users u ON u.id = pcl.candidate_user_id
                    LEFT JOIN hubt.candidate_profiles cp ON cp.user_id = u.id
                    WHERE pcl.parent_user_id = ?
                    ORDER BY pcl.created_at DESC LIMIT 1
                    """, userId).stream().findFirst().ifPresent(out::putAll);
        }

        return out;
    }

    public static double computePriorityBonus(String area, String object) {
        double areaPts = switch (area == null ? "KV3" : area.toUpperCase(Locale.ROOT)) {
            case "KV1" -> 0.75;
            case "KV2_NT" -> 0.50;
            case "KV2" -> 0.25;
            default -> 0.0;
        };
        double objPts = switch (object == null ? "NONE" : object.toUpperCase(Locale.ROOT)) {
            case "UT1" -> 2.0;
            case "UT2" -> 1.0;
            default -> 0.0;
        };
        return areaPts + objPts;
    }

    private BigDecimal computeCompletion(Map<String, Object> body, boolean isParent) {
        List<String> keys = isParent
                ? List.of("fullName", "phone", "relationship", "schoolName", "provinceCode",
                "graduationYear", "preferredAdmissionMethod", "tuitionBudgetTier", "hubtOrientation", "careerGoal")
                : List.of("fullName", "phone", "dateOfBirth", "identityNumber", "schoolName",
                "provinceCode", "graduationYear", "priorityArea", "preferredAdmissionMethod",
                "tuitionBudgetTier", "academicConductRank", "careerGoal");

        int filled = 0;
        for (String key : keys) {
            Object value = body.get(key);
            if (value != null && !String.valueOf(value).trim().isBlank() && !"UNDISCLOSED".equals(String.valueOf(value))) {
                filled++;
            }
        }
        return BigDecimal.valueOf(filled)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(keys.size()), 2, RoundingMode.HALF_UP);
    }

    private List<String> userRoles(UUID userId) {
        return jdbc.queryForList("""
                SELECT r.code FROM hubt.user_roles ur
                JOIN hubt.roles r ON r.id = ur.role_id
                WHERE ur.user_id = ? AND ur.active = TRUE AND r.active = TRUE
                """, String.class, userId);
    }

    private String existingCandidateCode(UUID userId) {
        return jdbc.queryForList("SELECT candidate_code FROM hubt.candidate_profiles WHERE user_id = ? LIMIT 1", String.class, userId)
                .stream().findFirst().orElse(null);
    }

    private Map<String, Boolean> parseChecklist(Object raw) {
        if (raw == null) return Map.of();
        try {
            return objectMapper.readValue(String.valueOf(raw), new TypeReference<>() {});
        } catch (Exception ignored) {
            return Map.of();
        }
    }

    private String serializeChecklist(Object raw) {
        if (raw == null) return "{}";
        try {
            if (raw instanceof Map<?, ?> map) {
                Map<String, Boolean> clean = new LinkedHashMap<>();
                map.forEach((k, v) -> {
                    if (k != null) clean.put(String.valueOf(k), Boolean.TRUE.equals(v));
                });
                return objectMapper.writeValueAsString(clean);
            }
            return "{}";
        } catch (Exception ignored) {
            return "{}";
        }
    }

    private String validateOptionalEnum(String value, Set<String> allowed, String errorMessage) {
        if (value == null) return null;
        String upper = value.toUpperCase(Locale.ROOT);
        if (!allowed.contains(upper)) {
            throw new BusinessException("INVALID_FIELD", errorMessage);
        }
        return upper;
    }

    private String normalizePhone(String raw) {
        if (raw == null) return null;
        String normalized = raw.replaceAll("[\\s.-]+", "");
        if (!normalized.matches("^(\\+84|0)[0-9]{8,11}$")) {
            throw new BusinessException("PHONE_INVALID", "Số điện thoại chưa đúng định dạng Việt Nam (VD: 0912345678).");
        }
        return normalized;
    }

    private String normalizeIdentity(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("\\s+", "");
        if (!digits.matches("^[0-9]{9,12}$")) {
            throw new BusinessException("IDENTITY_NUMBER_INVALID", "Số CCCD/CMND phải gồm từ 9 đến 12 chữ số.");
        }
        return digits;
    }

    private LocalDate parseDate(Object raw) {
        String s = text(raw);
        if (s == null) return null;
        try {
            return LocalDate.parse(s);
        } catch (Exception e) {
            throw new BusinessException("DATE_OF_BIRTH_INVALID", "Ngày sinh không đúng định dạng YYYY-MM-DD.");
        }
    }

    private String defaultStr(String value, String fallback) {
        return value == null ? fallback : value;
    }

    private String text(Object value) {
        if (value == null) return null;
        String text = String.valueOf(value).trim();
        return text.isBlank() ? null : text;
    }

    private Integer integer(Object value) {
        if (value == null || String.valueOf(value).trim().isBlank()) return null;
        return Integer.valueOf(String.valueOf(value).trim());
    }
}
