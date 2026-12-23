package com.hubt.assistant.admin.manage.service;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.sql.Array;
import java.time.OffsetDateTime;
import java.util.*;

@Service
public class AdminManagementService {

    private static final Set<String> USER_STATUSES = Set.of("PENDING", "ACTIVE", "LOCKED", "SUSPENDED", "DELETED");
    private static final Set<String> GENERIC_STATUSES = Set.of("ACTIVE", "INACTIVE");
    private static final Set<String> DEGREE_LEVELS = Set.of("COLLEGE", "BACHELOR", "MASTER", "DOCTOR");

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;

    public AdminManagementService(JdbcTemplate jdbcTemplate, PasswordEncoder passwordEncoder) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
    }

    public Map<String, Object> getMeta() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("roles", jdbcTemplate.queryForList("""
                SELECT code, name
                FROM hubt.roles
                WHERE active = TRUE
                ORDER BY priority DESC, name
                """));
        data.put("faculties", jdbcTemplate.queryForList("""
                SELECT id, code, name
                FROM hubt.faculties
                WHERE status = 'ACTIVE'
                ORDER BY name
                """));
        data.put("majors", jdbcTemplate.queryForList("""
                SELECT id, code, name
                FROM hubt.majors
                WHERE deleted_at IS NULL
                ORDER BY name
                """));
        data.put("programs", jdbcTemplate.queryForList("""
                SELECT id, major_id AS "majorId", code, name
                FROM hubt.programs
                WHERE status = 'ACTIVE'
                ORDER BY name
                """));
        data.put("admissionYears", jdbcTemplate.queryForList("""
                SELECT id, year, name, status::text AS status
                FROM hubt.admission_years
                ORDER BY year DESC
                """));
        return data;
    }

    public Map<String, Object> getUsers(String keyword, String status, int page, int size) {
        page = Math.max(page, 0);
        size = Math.min(Math.max(size, 1), 100);
        String kw = normalizeKeyword(keyword);
        String normalizedStatus = normalizeOptional(status);

        String where = """
                WHERE u.deleted_at IS NULL
                  AND (? = '' OR LOWER(u.full_name) LIKE ? OR LOWER(u.email::text) LIKE ? OR LOWER(COALESCE(u.phone, '')) LIKE ?)
                  AND (? = '' OR u.account_status = ?)
                """;

        Object[] args = new Object[]{kw, like(kw), like(kw), like(kw), normalizedStatus, normalizedStatus};
        long total = queryLong("SELECT COUNT(*) FROM hubt.users u " + where, args);

        List<Map<String, Object>> rows = jdbcTemplate.queryForList("""
                SELECT
                    u.id,
                    u.full_name AS "fullName",
                    u.email::text AS email,
                    u.phone,
                    u.account_status AS "accountStatus",
                    u.email_verified AS "emailVerified",
                    u.phone_verified AS "phoneVerified",
                    u.last_login_at AS "lastLoginAt",
                    u.created_at AS "createdAt",
                    COALESCE(string_agg(DISTINCT r.code, ',' ORDER BY r.code), '') AS "roleCodes"
                FROM hubt.users u
                LEFT JOIN hubt.user_roles ur
                  ON ur.user_id = u.id
                 AND ur.active = TRUE
                 AND (ur.expired_at IS NULL OR ur.expired_at > NOW())
                LEFT JOIN hubt.roles r
                  ON r.id = ur.role_id
                 AND r.active = TRUE
                """ + where + """
                GROUP BY u.id
                ORDER BY u.created_at DESC
                LIMIT ? OFFSET ?
                """, concat(args, size, page * size));

        rows.forEach(this::splitRoleCodes);
        return page(rows, page, size, total);
    }

    @Transactional
    public Map<String, Object> createUser(Map<String, Object> body) {
        String fullName = requiredString(body, "fullName");
        String email = requiredString(body, "email").toLowerCase(Locale.ROOT);
        String phone = optionalString(body, "phone");
        String password = requiredString(body, "password");
        String status = validateUserStatus(optionalString(body, "accountStatus"), "ACTIVE");
        UUID universityId = resolveUniversity(body.get("universityId"));

        UUID userId = jdbcTemplate.queryForObject("""
                INSERT INTO hubt.users
                    (university_id, email, phone, password_hash, full_name, account_status, email_verified, phone_verified)
                VALUES (?, ?, ?, ?, ?, ?, FALSE, FALSE)
                RETURNING id
                """, UUID.class,
                universityId, email, blankToNull(phone), passwordEncoder.encode(password), fullName, status);

        List<String> roles = stringList(body.get("roles"));
        if (roles.isEmpty()) roles = List.of("CANDIDATE");
        replaceRoles(userId, universityId, roles);
        ensureCandidateProfileIfNeeded(userId, roles);
        return getUser(userId);
    }

    @Transactional
    public Map<String, Object> updateUser(UUID id, Map<String, Object> body) {
        Map<String, Object> current = getUser(id);
        String fullName = valueOr(body, "fullName", current.get("fullName"));
        String email = valueOr(body, "email", current.get("email")).toLowerCase(Locale.ROOT);
        String phone = body.containsKey("phone") ? optionalString(body, "phone") : Objects.toString(current.get("phone"), null);
        String status = validateUserStatus(
                body.containsKey("accountStatus") ? optionalString(body, "accountStatus") : Objects.toString(current.get("accountStatus"), "ACTIVE"),
                "ACTIVE"
        );

        jdbcTemplate.update("""
                UPDATE hubt.users
                SET full_name = ?, email = ?, phone = ?, account_status = ?, updated_at = NOW(), version = version + 1
                WHERE id = ? AND deleted_at IS NULL
                """, fullName, email, blankToNull(phone), status, id);

        String password = optionalString(body, "password");
        if (password != null && !password.isBlank()) {
            jdbcTemplate.update("""
                    UPDATE hubt.users SET password_hash = ?, updated_at = NOW(), version = version + 1 WHERE id = ?
                    """, passwordEncoder.encode(password), id);
        }

        if (body.containsKey("roles")) {
            UUID universityId = jdbcTemplate.queryForObject(
                    "SELECT university_id FROM hubt.users WHERE id = ?", UUID.class, id);
            List<String> roles = stringList(body.get("roles"));
            replaceRoles(id, universityId, roles);
            ensureCandidateProfileIfNeeded(id, roles);
        }

        return getUser(id);
    }

    @Transactional
    public Map<String, Object> updateUserStatus(UUID id, Map<String, Object> body) {
        String status = validateUserStatus(requiredString(body, "status"), null);
        jdbcTemplate.update("""
                UPDATE hubt.users
                SET account_status = ?, updated_at = NOW(), version = version + 1
                WHERE id = ? AND deleted_at IS NULL
                """, status, id);
        return getUser(id);
    }

    @Transactional
    public Map<String, Object> deleteUser(UUID id) {
        if (hasRole(id, "SYSTEM_ADMIN")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không xóa tài khoản SYSTEM_ADMIN bằng thao tác này");
        }
        int updated = jdbcTemplate.update("""
                UPDATE hubt.users
                SET account_status = 'DELETED', deleted_at = NOW(), updated_at = NOW(), version = version + 1
                WHERE id = ? AND deleted_at IS NULL
                """, id);
        jdbcTemplate.update("UPDATE hubt.user_roles SET active = FALSE WHERE user_id = ?", id);
        return Map.of("deleted", updated > 0, "id", id);
    }

    public Map<String, Object> getCandidates(String keyword, String status, int page, int size) {
        page = Math.max(page, 0);
        size = Math.min(Math.max(size, 1), 100);
        String kw = normalizeKeyword(keyword);
        String normalizedStatus = normalizeOptional(status);

        String where = """
                WHERE u.deleted_at IS NULL
                  AND EXISTS (
                      SELECT 1 FROM hubt.user_roles ur2
                      JOIN hubt.roles r2 ON r2.id = ur2.role_id
                      WHERE ur2.user_id = u.id AND ur2.active = TRUE AND r2.code = 'CANDIDATE'
                  )
                  AND (? = '' OR LOWER(u.full_name) LIKE ? OR LOWER(u.email::text) LIKE ? OR LOWER(COALESCE(cp.candidate_code, '')) LIKE ?)
                  AND (? = '' OR u.account_status = ?)
                """;
        Object[] args = new Object[]{kw, like(kw), like(kw), like(kw), normalizedStatus, normalizedStatus};
        long total = queryLong("SELECT COUNT(*) FROM hubt.users u LEFT JOIN hubt.candidate_profiles cp ON cp.user_id = u.id " + where, args);

        List<Map<String, Object>> rows = jdbcTemplate.queryForList("""
                SELECT
                    u.id,
                    cp.id AS "profileId",
                    cp.candidate_code AS "candidateCode",
                    u.full_name AS "fullName",
                    u.email::text AS email,
                    u.phone,
                    u.account_status AS "accountStatus",
                    cp.identity_number AS "identityNumber",
                    cp.school_name AS "schoolName",
                    cp.province_code AS "provinceCode",
                    cp.district_code AS "districtCode",
                    cp.graduation_year AS "graduationYear",
                    cp.education_level AS "educationLevel",
                    cp.career_goal AS "careerGoal",
                    cp.preferred_study_location AS "preferredStudyLocation",
                    cp.profile_completion_percent AS "profileCompletionPercent",
                    (SELECT COUNT(*) FROM hubt.candidate_interests ci WHERE ci.candidate_id = u.id) AS "interestCount",
                    u.created_at AS "createdAt"
                FROM hubt.users u
                LEFT JOIN hubt.candidate_profiles cp ON cp.user_id = u.id
                """ + where + """
                ORDER BY u.created_at DESC
                LIMIT ? OFFSET ?
                """, concat(args, size, page * size));

        return page(rows, page, size, total);
    }

    @Transactional
    public Map<String, Object> createCandidate(Map<String, Object> body) {
        Map<String, Object> userBody = new LinkedHashMap<>(body);
        userBody.put("roles", List.of("CANDIDATE"));
        Map<String, Object> user = createUser(userBody);
        UUID userId = UUID.fromString(user.get("id").toString());
        updateCandidateProfile(userId, body);
        return getCandidate(userId);
    }

    @Transactional
    public Map<String, Object> updateCandidate(UUID userId, Map<String, Object> body) {
        Map<String, Object> userBody = new LinkedHashMap<>();
        copyIfPresent(body, userBody, "fullName", "email", "phone", "accountStatus", "password");
        if (!userBody.isEmpty()) updateUser(userId, userBody);
        updateCandidateProfile(userId, body);
        return getCandidate(userId);
    }

    public Map<String, Object> getMajors(String keyword, String status, int page, int size) {
        page = Math.max(page, 0);
        size = Math.min(Math.max(size, 1), 100);
        String kw = normalizeKeyword(keyword);
        String st = normalizeOptional(status);
        String where = """
                WHERE m.deleted_at IS NULL
                  AND (? = '' OR LOWER(m.name) LIKE ? OR LOWER(m.code) LIKE ?)
                  AND (? = '' OR m.status::text = ?)
                """;
        Object[] args = new Object[]{kw, like(kw), like(kw), st, st};
        long total = queryLong("SELECT COUNT(*) FROM hubt.majors m " + where, args);
        List<Map<String, Object>> rows = jdbcTemplate.queryForList("""
                SELECT
                    m.id,
                    m.code,
                    m.name,
                    m.degree_level::text AS "degreeLevel",
                    m.duration_years AS "durationYears",
                    m.description,
                    m.learning_outcomes AS "learningOutcomes",
                    m.career_opportunities AS "careerOpportunities",
                    m.required_skills AS "requiredSkills",
                    m.thumbnail_url AS "thumbnailUrl",
                    m.status::text AS status,
                    f.id AS "facultyId",
                    f.name AS "facultyName",
                    u.id AS "universityId",
                    u.name AS "universityName",
                    (SELECT COUNT(*) FROM hubt.programs p WHERE p.major_id = m.id) AS "programCount"
                FROM hubt.majors m
                JOIN hubt.universities u ON u.id = m.university_id
                LEFT JOIN hubt.faculties f ON f.id = m.faculty_id
                """ + where + """
                ORDER BY m.name
                LIMIT ? OFFSET ?
                """, concat(args, size, page * size));
        return page(rows, page, size, total);
    }

    @Transactional
    public Map<String, Object> createMajor(Map<String, Object> body) {
        UUID universityId = resolveUniversity(body.get("universityId"));
        UUID facultyId = optionalUuid(body.get("facultyId"));
        String degreeLevel = validateSet(optionalString(body, "degreeLevel"), DEGREE_LEVELS, "BACHELOR", "degreeLevel");
        String status = validateSet(optionalString(body, "status"), GENERIC_STATUSES, "ACTIVE", "status");

        UUID id = jdbcTemplate.queryForObject("""
                INSERT INTO hubt.majors
                    (university_id, faculty_id, code, name, degree_level, duration_years, description,
                     learning_outcomes, career_opportunities, required_skills, thumbnail_url, status)
                VALUES (?, ?, ?, ?, CAST(? AS hubt.degree_level), ?, ?, ?, ?, ?, ?, CAST(? AS hubt.generic_status))
                RETURNING id
                """, UUID.class,
                universityId,
                facultyId,
                requiredString(body, "code").toUpperCase(Locale.ROOT),
                requiredString(body, "name"),
                degreeLevel,
                optionalBigDecimal(body.get("durationYears")),
                optionalString(body, "description"),
                optionalString(body, "learningOutcomes"),
                optionalString(body, "careerOpportunities"),
                optionalString(body, "requiredSkills"),
                optionalString(body, "thumbnailUrl"),
                status
        );
        return getMajor(id);
    }

    @Transactional
    public Map<String, Object> updateMajor(UUID id, Map<String, Object> body) {
        Map<String, Object> current = getMajor(id);
        UUID facultyId = body.containsKey("facultyId") ? optionalUuid(body.get("facultyId")) : optionalUuid(current.get("facultyId"));
        String degreeLevel = validateSet(valueOr(body, "degreeLevel", current.get("degreeLevel")), DEGREE_LEVELS, "BACHELOR", "degreeLevel");
        String status = validateSet(valueOr(body, "status", current.get("status")), GENERIC_STATUSES, "ACTIVE", "status");

        jdbcTemplate.update("""
                UPDATE hubt.majors
                SET faculty_id = ?, code = ?, name = ?, degree_level = CAST(? AS hubt.degree_level),
                    duration_years = ?, description = ?, learning_outcomes = ?, career_opportunities = ?,
                    required_skills = ?, thumbnail_url = ?, status = CAST(? AS hubt.generic_status), updated_at = NOW()
                WHERE id = ? AND deleted_at IS NULL
                """,
                facultyId,
                valueOr(body, "code", current.get("code")).toUpperCase(Locale.ROOT),
                valueOr(body, "name", current.get("name")),
                degreeLevel,
                body.containsKey("durationYears") ? optionalBigDecimal(body.get("durationYears")) : optionalBigDecimal(current.get("durationYears")),
                body.containsKey("description") ? optionalString(body, "description") : Objects.toString(current.get("description"), null),
                body.containsKey("learningOutcomes") ? optionalString(body, "learningOutcomes") : Objects.toString(current.get("learningOutcomes"), null),
                body.containsKey("careerOpportunities") ? optionalString(body, "careerOpportunities") : Objects.toString(current.get("careerOpportunities"), null),
                body.containsKey("requiredSkills") ? optionalString(body, "requiredSkills") : Objects.toString(current.get("requiredSkills"), null),
                body.containsKey("thumbnailUrl") ? optionalString(body, "thumbnailUrl") : Objects.toString(current.get("thumbnailUrl"), null),
                status,
                id
        );
        return getMajor(id);
    }

    @Transactional
    public Map<String, Object> deleteMajor(UUID id) {
        int updated = jdbcTemplate.update("""
                UPDATE hubt.majors
                SET status = CAST('INACTIVE' AS hubt.generic_status), deleted_at = NOW(), updated_at = NOW()
                WHERE id = ? AND deleted_at IS NULL
                """, id);
        return Map.of("deleted", updated > 0, "id", id);
    }

    public Map<String, Object> getAdmissionPlans(String keyword, int page, int size) {
        page = Math.max(page, 0);
        size = Math.min(Math.max(size, 1), 100);
        String kw = normalizeKeyword(keyword);
        String where = """
                WHERE (? = '' OR LOWER(m.name) LIKE ? OR LOWER(m.code) LIKE ? OR CAST(ay.year AS text) LIKE ?)
                """;
        Object[] args = new Object[]{kw, like(kw), like(kw), "%" + kw + "%"};
        long total = queryLong("""
                SELECT COUNT(*)
                FROM hubt.major_admission_plans map
                JOIN hubt.majors m ON m.id = map.major_id
                JOIN hubt.admission_years ay ON ay.id = map.admission_year_id
                """ + where, args);

        List<Map<String, Object>> rows = jdbcTemplate.queryForList("""
                SELECT
                    map.id,
                    map.admission_year_id AS "admissionYearId",
                    ay.year AS "admissionYear",
                    map.major_id AS "majorId",
                    m.code AS "majorCode",
                    m.name AS "majorName",
                    map.program_id AS "programId",
                    p.name AS "programName",
                    map.total_quota AS "totalQuota",
                    map.tuition_fee AS "tuitionFee",
                    map.expected_cutoff AS "expectedCutoff",
                    map.application_open AS "applicationOpen",
                    map.notes,
                    map.created_at AS "createdAt",
                    map.updated_at AS "updatedAt"
                FROM hubt.major_admission_plans map
                JOIN hubt.majors m ON m.id = map.major_id
                JOIN hubt.admission_years ay ON ay.id = map.admission_year_id
                LEFT JOIN hubt.programs p ON p.id = map.program_id
                """ + where + """
                ORDER BY ay.year DESC, m.name
                LIMIT ? OFFSET ?
                """, concat(args, size, page * size));
        return page(rows, page, size, total);
    }

    @Transactional
    public Map<String, Object> createAdmissionPlan(Map<String, Object> body) {
        UUID id = jdbcTemplate.queryForObject("""
                INSERT INTO hubt.major_admission_plans
                    (admission_year_id, major_id, program_id, total_quota, tuition_fee, expected_cutoff, application_open, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """, UUID.class,
                requiredUuid(body.get("admissionYearId"), "admissionYearId"),
                requiredUuid(body.get("majorId"), "majorId"),
                optionalUuid(body.get("programId")),
                requiredInt(body.get("totalQuota"), "totalQuota"),
                optionalBigDecimal(body.get("tuitionFee")),
                optionalBigDecimal(body.get("expectedCutoff")),
                booleanValue(body.get("applicationOpen"), true),
                optionalString(body, "notes")
        );
        return getAdmissionPlan(id);
    }

    @Transactional
    public Map<String, Object> updateAdmissionPlan(UUID id, Map<String, Object> body) {
        Map<String, Object> current = getAdmissionPlan(id);
        jdbcTemplate.update("""
                UPDATE hubt.major_admission_plans
                SET admission_year_id = ?, major_id = ?, program_id = ?, total_quota = ?, tuition_fee = ?,
                    expected_cutoff = ?, application_open = ?, notes = ?, updated_at = NOW()
                WHERE id = ?
                """,
                body.containsKey("admissionYearId") ? requiredUuid(body.get("admissionYearId"), "admissionYearId") : requiredUuid(current.get("admissionYearId"), "admissionYearId"),
                body.containsKey("majorId") ? requiredUuid(body.get("majorId"), "majorId") : requiredUuid(current.get("majorId"), "majorId"),
                body.containsKey("programId") ? optionalUuid(body.get("programId")) : optionalUuid(current.get("programId")),
                body.containsKey("totalQuota") ? requiredInt(body.get("totalQuota"), "totalQuota") : requiredInt(current.get("totalQuota"), "totalQuota"),
                body.containsKey("tuitionFee") ? optionalBigDecimal(body.get("tuitionFee")) : optionalBigDecimal(current.get("tuitionFee")),
                body.containsKey("expectedCutoff") ? optionalBigDecimal(body.get("expectedCutoff")) : optionalBigDecimal(current.get("expectedCutoff")),
                body.containsKey("applicationOpen") ? booleanValue(body.get("applicationOpen"), true) : booleanValue(current.get("applicationOpen"), true),
                body.containsKey("notes") ? optionalString(body, "notes") : Objects.toString(current.get("notes"), null),
                id
        );
        return getAdmissionPlan(id);
    }

    @Transactional
    public Map<String, Object> deleteAdmissionPlan(UUID id) {
        int deleted = jdbcTemplate.update("DELETE FROM hubt.major_admission_plans WHERE id = ?", id);
        return Map.of("deleted", deleted > 0, "id", id);
    }


    public List<Map<String, Object>> getDiscTests() {
        return jdbcTemplate.queryForList("""
                SELECT
                    t.id,
                    t.code,
                    t.name,
                    t.version,
                    t.description,
                    t.scoring_method AS "scoringMethod",
                    t.duration_minutes AS "durationMinutes",
                    t.status::text AS status,
                    t.published_at AS "publishedAt",
                    (SELECT COUNT(*) FROM hubt.test_questions q WHERE q.test_id = t.id) AS "questionCount",
                    (SELECT COUNT(*) FROM hubt.test_attempts a WHERE a.test_id = t.id) AS "attemptCount"
                FROM hubt.tests t
                WHERE t.test_type = CAST('DISC' AS hubt.test_type)
                ORDER BY t.created_at DESC
                """);
    }

    @Transactional
    public Map<String, Object> createDiscTest(Map<String, Object> body) {
        UUID universityId = resolveUniversity(body.get("universityId"));
        String status = validateSet(optionalString(body, "status"), Set.of("DRAFT", "PUBLISHED", "ARCHIVED"), "DRAFT", "status");
        UUID id = jdbcTemplate.queryForObject("""
                INSERT INTO hubt.tests
                    (university_id, code, name, test_type, version, description, scoring_method, duration_minutes, status, published_at)
                VALUES (?, ?, ?, CAST('DISC' AS hubt.test_type), ?, ?, ?, ?, CAST(? AS hubt.test_status),
                        CASE WHEN ? = 'PUBLISHED' THEN NOW() ELSE NULL END)
                RETURNING id
                """, UUID.class,
                universityId,
                requiredString(body, "code").toUpperCase(Locale.ROOT),
                requiredString(body, "name"),
                body.get("version") == null ? 1 : requiredInt(body.get("version"), "version"),
                optionalString(body, "description"),
                Optional.ofNullable(optionalString(body, "scoringMethod")).orElse("DIMENSION_SUM_NORMALIZED"),
                optionalInt(body.get("durationMinutes")),
                status,
                status
        );
        return getDiscTest(id);
    }

    @Transactional
    public Map<String, Object> updateDiscTest(UUID id, Map<String, Object> body) {
        Map<String, Object> current = getDiscTest(id);
        String status = validateSet(valueOr(body, "status", current.get("status")), Set.of("DRAFT", "PUBLISHED", "ARCHIVED"), "DRAFT", "status");
        jdbcTemplate.update("""
                UPDATE hubt.tests
                SET code = ?, name = ?, version = ?, description = ?, scoring_method = ?, duration_minutes = ?,
                    status = CAST(? AS hubt.test_status),
                    published_at = CASE WHEN ? = 'PUBLISHED' THEN COALESCE(published_at, NOW()) ELSE published_at END,
                    updated_at = NOW()
                WHERE id = ? AND test_type = CAST('DISC' AS hubt.test_type)
                """,
                valueOr(body, "code", current.get("code")).toUpperCase(Locale.ROOT),
                valueOr(body, "name", current.get("name")),
                body.containsKey("version") ? requiredInt(body.get("version"), "version") : requiredInt(current.get("version"), "version"),
                body.containsKey("description") ? optionalString(body, "description") : Objects.toString(current.get("description"), null),
                body.containsKey("scoringMethod") ? optionalString(body, "scoringMethod") : Objects.toString(current.get("scoringMethod"), "DIMENSION_SUM_NORMALIZED"),
                body.containsKey("durationMinutes") ? optionalInt(body.get("durationMinutes")) : optionalInt(current.get("durationMinutes")),
                status, status, id
        );
        return getDiscTest(id);
    }

    @Transactional
    public Map<String, Object> deleteDiscTest(UUID id) {
        Long attempts = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM hubt.test_attempts WHERE test_id = ?", Long.class, id);
        if (attempts != null && attempts > 0) {
            jdbcTemplate.update("UPDATE hubt.tests SET status = CAST('ARCHIVED' AS hubt.test_status), updated_at = NOW() WHERE id = ?", id);
            return Map.of("deleted", false, "archived", true, "id", id, "reason", "Bài test đã có lượt làm nên được ARCHIVED để bảo toàn lịch sử");
        }
        int deleted = jdbcTemplate.update("DELETE FROM hubt.tests WHERE id = ? AND test_type = CAST('DISC' AS hubt.test_type)", id);
        return Map.of("deleted", deleted > 0, "archived", false, "id", id);
    }

    public List<Map<String, Object>> getDiscQuestions(UUID testId) {
        List<Map<String, Object>> questions = jdbcTemplate.queryForList("""
                SELECT
                    q.id,
                    q.test_id AS "testId",
                    q.content,
                    q.question_type::text AS "questionType",
                    q.display_order AS "displayOrder",
                    q.required,
                    q.status::text AS status
                FROM hubt.test_questions q
                WHERE q.test_id = ?
                ORDER BY q.display_order
                """, testId);
        for (Map<String, Object> q : questions) {
            q.put("choices", jdbcTemplate.queryForList("""
                    SELECT id, content, value, dimension_code AS "dimensionCode", display_order AS "displayOrder"
                    FROM hubt.test_choices
                    WHERE question_id = ?
                    ORDER BY display_order
                    """, q.get("id")));
        }
        return questions;
    }

    @Transactional
    public Map<String, Object> createDiscQuestion(UUID testId, Map<String, Object> body) {
        prepareDiscDatabaseContext();
        getDiscTest(testId);
        int displayOrder = body.get("displayOrder") == null
                ? Optional.ofNullable(jdbcTemplate.queryForObject("SELECT COALESCE(MAX(display_order), 0) + 1 FROM hubt.test_questions WHERE test_id = ?", Integer.class, testId)).orElse(1)
                : requiredInt(body.get("displayOrder"), "displayOrder");
        String questionType = validateSet(optionalString(body, "questionType"), Set.of("SINGLE_CHOICE", "MULTIPLE_CHOICE", "SCALE", "TEXT", "RANKING"), "SINGLE_CHOICE", "questionType");
        String status = validateSet(optionalString(body, "status"), GENERIC_STATUSES, "ACTIVE", "status");
        String questionTypeExpr = sqlValueExpression(
                "test_questions",
                "question_type",
                "question_type"
        );
        String statusExpr = sqlValueExpression(
                "test_questions",
                "status",
                "generic_status"
        );

        String insertSql = """
                INSERT INTO hubt.test_questions
                    (test_id, content, question_type, display_order, required, status)
                VALUES (?, ?, %s, ?, ?, %s)
                RETURNING id
                """.formatted(questionTypeExpr, statusExpr);

        UUID questionId = jdbcTemplate.queryForObject(
                insertSql,
                UUID.class,
                testId,
                requiredString(body, "content"),
                questionType,
                displayOrder,
                booleanValue(body.get("required"), true),
                status
        );
        replaceQuestionChoices(questionId, body.get("choices"));
        return getDiscQuestion(questionId);
    }

    @Transactional
    public Map<String, Object> importDiscQuestions(UUID testId, Map<String, Object> body) {
        prepareDiscDatabaseContext();
        Map<String, Object> test = getDiscTest(testId);

        String originalTestStatus = String.valueOf(test.getOrDefault("status", "DRAFT"));
        Long attemptCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM hubt.test_attempts WHERE test_id = ?",
                Long.class,
                testId
        );

        boolean restorePublishedStatus = false;
        if ("PUBLISHED".equalsIgnoreCase(originalTestStatus)) {
            if (attemptCount != null && attemptCount > 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Bài DISC đã được công bố và đã có lượt làm. Hãy tạo version mới trước khi import."
                );
            }

            String testStatusExpr = sqlValueExpression("tests", "status", "test_status");
            jdbcTemplate.update(
                    ("UPDATE hubt.tests SET status = %s, updated_at = NOW() WHERE id = ?")
                            .formatted(testStatusExpr),
                    "DRAFT",
                    testId
            );
            restorePublishedStatus = true;
        }

        Object questionsObject = body.get("questions");
        if (!(questionsObject instanceof Collection<?> collection) || collection.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File import không có câu hỏi hợp lệ");
        }
        if (collection.size() > 200) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mỗi lần chỉ được import tối đa 200 câu hỏi");
        }

        boolean replaceExisting = booleanValue(body.get("replaceExisting"), false);
        Long answerCount = jdbcTemplate.queryForObject("""
                SELECT COUNT(*)
                FROM hubt.test_attempt_answers taa
                JOIN hubt.test_questions tq ON tq.id = taa.question_id
                WHERE tq.test_id = ?
                """, Long.class, testId);

        if (replaceExisting && answerCount != null && answerCount > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Bài DISC đã có câu trả lời. Không thể ghi đè câu hỏi; hãy tạo version mới."
            );
        }

        if (replaceExisting) {
            jdbcTemplate.update("DELETE FROM hubt.test_questions WHERE test_id = ?", testId);
        }

        Set<Integer> usedOrders = new HashSet<>(jdbcTemplate.queryForList(
                "SELECT display_order FROM hubt.test_questions WHERE test_id = ?",
                Integer.class,
                testId
        ));

        int nextOrder = Optional.ofNullable(jdbcTemplate.queryForObject(
                "SELECT COALESCE(MAX(display_order), 0) + 1 FROM hubt.test_questions WHERE test_id = ?",
                Integer.class,
                testId
        )).orElse(1);

        int importedQuestions = 0;
        int importedChoices = 0;
        List<Map<String, Object>> imported = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        int rowNumber = 1;

        for (Object item : collection) {
            rowNumber++;
            if (!(item instanceof Map<?, ?> raw)) {
                errors.add("Dòng " + rowNumber + ": dữ liệu không hợp lệ");
                continue;
            }

            Map<String, Object> question = new LinkedHashMap<>();
            raw.forEach((k, v) -> question.put(String.valueOf(k), v));

            try {
                String content = requiredString(question, "content");
                int displayOrder = question.get("displayOrder") == null
                        ? nextOrder++
                        : requiredInt(question.get("displayOrder"), "displayOrder");

                if (!usedOrders.add(displayOrder)) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "STT " + displayOrder + " bị trùng"
                    );
                }

                String questionType = validateSet(
                        optionalString(question, "questionType"),
                        Set.of("SINGLE_CHOICE", "MULTIPLE_CHOICE", "SCALE", "TEXT", "RANKING"),
                        "SINGLE_CHOICE",
                        "questionType"
                );
                String status = validateSet(
                        optionalString(question, "status"),
                        GENERIC_STATUSES,
                        "ACTIVE",
                        "status"
                );

                Object choicesObject = question.get("choices");
                if (!(choicesObject instanceof Collection<?> choices) || choices.size() != 4) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Mỗi câu DISC phải có đúng 4 lựa chọn D/I/S/C"
                    );
                }

                Set<String> dimensions = new HashSet<>();
                for (Object choiceObject : choices) {
                    if (!(choiceObject instanceof Map<?, ?> choiceRaw)) continue;
                    Object dimensionValue = choiceRaw.get("dimensionCode");
                    if (dimensionValue != null) {
                        dimensions.add(String.valueOf(dimensionValue).trim().toUpperCase(Locale.ROOT));
                    }
                }
                if (!dimensions.equals(Set.of("D", "I", "S", "C"))) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "4 lựa chọn phải chứa đủ dimension D, I, S, C"
                    );
                }

                Map<String, Object> normalized = new LinkedHashMap<>();
                normalized.put("content", content);
                normalized.put("displayOrder", displayOrder);
                normalized.put("questionType", questionType);
                normalized.put("required", booleanValue(question.get("required"), true));
                normalized.put("status", status);
                normalized.put("choices", choicesObject);

                Map<String, Object> saved = createDiscQuestion(testId, normalized);
                imported.add(saved);
                importedQuestions++;
                importedChoices += 4;

            } catch (ResponseStatusException ex) {
                errors.add("Dòng " + rowNumber + ": " + ex.getReason());
            } catch (Exception ex) {
                // SQL error inside a PostgreSQL transaction marks the transaction as aborted.
                // Fail fast here instead of continuing and producing dozens of SQL state 25P02 errors.
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Import thất bại tại dòng " + rowNumber + ": " + rootCauseMessage(ex),
                        ex
                );
            }
        }

        if (!errors.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Import thất bại: " + String.join(" | ", errors)
            );
        }

        if (restorePublishedStatus) {
            String testStatusExpr = sqlValueExpression("tests", "status", "test_status");
            jdbcTemplate.update(
                    ("UPDATE hubt.tests SET status = %s, published_at = COALESCE(published_at, NOW()), updated_at = NOW() WHERE id = ?")
                            .formatted(testStatusExpr),
                    "PUBLISHED",
                    testId
            );
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("testId", testId);
        result.put("restoredPublishedStatus", restorePublishedStatus);
        result.put("testCode", test.get("code"));
        result.put("replaceExisting", replaceExisting);
        result.put("importedQuestions", importedQuestions);
        result.put("importedChoices", importedChoices);
        result.put("questions", imported);
        return result;
    }

    @Transactional
    public Map<String, Object> updateDiscQuestion(UUID questionId, Map<String, Object> body) {
        prepareDiscDatabaseContext();
        ensureQuestionNotAnswered(questionId);
        Map<String, Object> current = getDiscQuestion(questionId);
        String questionType = validateSet(valueOr(body, "questionType", current.get("questionType")), Set.of("SINGLE_CHOICE", "MULTIPLE_CHOICE", "SCALE", "TEXT", "RANKING"), "SINGLE_CHOICE", "questionType");
        String status = validateSet(valueOr(body, "status", current.get("status")), GENERIC_STATUSES, "ACTIVE", "status");
        String questionTypeExpr = sqlValueExpression(
                "test_questions",
                "question_type",
                "question_type"
        );
        String statusExpr = sqlValueExpression(
                "test_questions",
                "status",
                "generic_status"
        );

        String updateSql = """
                UPDATE hubt.test_questions
                SET content = ?,
                    question_type = %s,
                    display_order = ?,
                    required = ?,
                    status = %s,
                    updated_at = NOW()
                WHERE id = ?
                """.formatted(questionTypeExpr, statusExpr);

        jdbcTemplate.update(
                updateSql,
                valueOr(body, "content", current.get("content")),
                questionType,
                body.containsKey("displayOrder")
                        ? requiredInt(body.get("displayOrder"), "displayOrder")
                        : requiredInt(current.get("displayOrder"), "displayOrder"),
                body.containsKey("required")
                        ? booleanValue(body.get("required"), true)
                        : booleanValue(current.get("required"), true),
                status,
                questionId
        );
        if (body.containsKey("choices")) replaceQuestionChoices(questionId, body.get("choices"));
        return getDiscQuestion(questionId);
    }

    @Transactional
    public Map<String, Object> deleteDiscQuestion(UUID questionId) {
        prepareDiscDatabaseContext();
        ensureQuestionNotAnswered(questionId);
        int deleted = jdbcTemplate.update("DELETE FROM hubt.test_questions WHERE id = ?", questionId);
        return Map.of("deleted", deleted > 0, "id", questionId);
    }

    private Map<String, Object> getDiscTest(UUID id) {
        try {
            return jdbcTemplate.queryForMap("""
                    SELECT id, code, name, version, description, scoring_method AS "scoringMethod",
                           duration_minutes AS "durationMinutes", status::text AS status, published_at AS "publishedAt"
                    FROM hubt.tests
                    WHERE id = ? AND test_type = CAST('DISC' AS hubt.test_type)
                    """, id);
        } catch (EmptyResultDataAccessException ex) {
            throw notFound("Không tìm thấy bài DISC");
        }
    }

    private Map<String, Object> getDiscQuestion(UUID id) {
        try {
            Map<String, Object> q = jdbcTemplate.queryForMap("""
                    SELECT id, test_id AS "testId", content, question_type::text AS "questionType",
                           display_order AS "displayOrder", required, status::text AS status
                    FROM hubt.test_questions WHERE id = ?
                    """, id);
            q.put("choices", jdbcTemplate.queryForList("""
                    SELECT id, content, value, dimension_code AS "dimensionCode", display_order AS "displayOrder"
                    FROM hubt.test_choices WHERE question_id = ? ORDER BY display_order
                    """, id));
            return q;
        } catch (EmptyResultDataAccessException ex) {
            throw notFound("Không tìm thấy câu hỏi DISC");
        }
    }

    private void ensureQuestionNotAnswered(UUID questionId) {
        Long count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM hubt.test_attempt_answers WHERE question_id = ?", Long.class, questionId);
        if (count != null && count > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Câu hỏi đã có câu trả lời; không thể sửa/xóa để bảo toàn lịch sử. Hãy tạo version DISC mới.");
        }
    }

    @SuppressWarnings("unchecked")
    private void replaceQuestionChoices(UUID questionId, Object choicesObject) {
        if (!(choicesObject instanceof Collection<?> collection)) return;
        jdbcTemplate.update("DELETE FROM hubt.test_choices WHERE question_id = ?", questionId);
        int order = 1;
        for (Object item : collection) {
            if (!(item instanceof Map<?, ?> raw)) continue;
            Map<String, Object> choice = new LinkedHashMap<>();
            raw.forEach((k, v) -> choice.put(String.valueOf(k), v));
            String content = requiredString(choice, "content");
            String dimension = requiredString(choice, "dimensionCode").toUpperCase(Locale.ROOT);
            if (!Set.of("D", "I", "S", "C").contains(dimension)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "dimensionCode chỉ nhận D/I/S/C");
            }
            BigDecimal value = optionalBigDecimal(choice.get("value"));
            if (value == null) value = BigDecimal.ONE;
            int displayOrder = choice.get("displayOrder") == null ? order : requiredInt(choice.get("displayOrder"), "displayOrder");
            jdbcTemplate.update("""
                    INSERT INTO hubt.test_choices (question_id, content, value, dimension_code, display_order)
                    VALUES (?, ?, ?, ?, ?)
                    """, questionId, content, value, dimension, displayOrder);
            order++;
        }
    }


    /**
     * Returns a JDBC placeholder suitable for the live PostgreSQL column type.
     *
     * Some HUBT database revisions use PostgreSQL ENUMs while newer migrations
     * use VARCHAR + CHECK constraints. This keeps the admin DISC module compatible
     * with both schemas.
     */

    private void prepareDiscDatabaseContext() {
        // The original PostgreSQL trigger uses unqualified type/table names.
        // SET LOCAL makes it compile reliably even when the JDBC connection search_path is public-only.
        jdbcTemplate.execute("SET LOCAL search_path TO hubt, public");
    }

    private String sqlValueExpression(
            String tableName,
            String columnName,
            String enumTypeName
    ) {
        String dataType = jdbcTemplate.queryForObject("""
                SELECT data_type
                FROM information_schema.columns
                WHERE table_schema = 'hubt'
                  AND table_name = ?
                  AND column_name = ?
                """,
                String.class,
                tableName,
                columnName
        );

        if ("USER-DEFINED".equalsIgnoreCase(dataType)) {
            return "CAST(? AS hubt." + enumTypeName + ")";
        }

        return "?";
    }

    private String rootCauseMessage(Throwable throwable) {
        Throwable current = throwable;
        while (current.getCause() != null) {
            current = current.getCause();
        }
        String message = current.getMessage();
        return message == null || message.isBlank()
                ? throwable.getClass().getSimpleName()
                : message;
    }

    // ---------- lookup helpers ----------

    private Map<String, Object> getUser(UUID id) {
        try {
            Map<String, Object> row = jdbcTemplate.queryForMap("""
                    SELECT
                        u.id,
                        u.university_id AS "universityId",
                        u.full_name AS "fullName",
                        u.email::text AS email,
                        u.phone,
                        u.account_status AS "accountStatus",
                        u.email_verified AS "emailVerified",
                        u.phone_verified AS "phoneVerified",
                        u.last_login_at AS "lastLoginAt",
                        COALESCE((SELECT string_agg(DISTINCT r.code, ',' ORDER BY r.code)
                                  FROM hubt.user_roles ur
                                  JOIN hubt.roles r ON r.id = ur.role_id
                                  WHERE ur.user_id = u.id AND ur.active = TRUE), '') AS "roleCodes"
                    FROM hubt.users u
                    WHERE u.id = ? AND u.deleted_at IS NULL
                    """, id);
            splitRoleCodes(row);
            return row;
        } catch (EmptyResultDataAccessException ex) {
            throw notFound("Không tìm thấy người dùng");
        }
    }

    private Map<String, Object> getCandidate(UUID userId) {
        try {
            return jdbcTemplate.queryForMap("""
                    SELECT
                        u.id,
                        cp.id AS "profileId",
                        cp.candidate_code AS "candidateCode",
                        u.full_name AS "fullName",
                        u.email::text AS email,
                        u.phone,
                        u.account_status AS "accountStatus",
                        cp.identity_number AS "identityNumber",
                        cp.school_name AS "schoolName",
                        cp.province_code AS "provinceCode",
                        cp.district_code AS "districtCode",
                        cp.graduation_year AS "graduationYear",
                        cp.education_level AS "educationLevel",
                        cp.career_goal AS "careerGoal",
                        cp.preferred_study_location AS "preferredStudyLocation",
                        cp.profile_completion_percent AS "profileCompletionPercent"
                    FROM hubt.users u
                    JOIN hubt.candidate_profiles cp ON cp.user_id = u.id
                    WHERE u.id = ? AND u.deleted_at IS NULL
                    """, userId);
        } catch (EmptyResultDataAccessException ex) {
            throw notFound("Không tìm thấy thí sinh");
        }
    }

    private Map<String, Object> getMajor(UUID id) {
        try {
            return jdbcTemplate.queryForMap("""
                    SELECT
                        m.id, m.code, m.name,
                        m.degree_level::text AS "degreeLevel",
                        m.duration_years AS "durationYears",
                        m.description,
                        m.learning_outcomes AS "learningOutcomes",
                        m.career_opportunities AS "careerOpportunities",
                        m.required_skills AS "requiredSkills",
                        m.thumbnail_url AS "thumbnailUrl",
                        m.status::text AS status,
                        m.faculty_id AS "facultyId",
                        f.name AS "facultyName",
                        m.university_id AS "universityId"
                    FROM hubt.majors m
                    LEFT JOIN hubt.faculties f ON f.id = m.faculty_id
                    WHERE m.id = ? AND m.deleted_at IS NULL
                    """, id);
        } catch (EmptyResultDataAccessException ex) {
            throw notFound("Không tìm thấy ngành học");
        }
    }

    private Map<String, Object> getAdmissionPlan(UUID id) {
        try {
            return jdbcTemplate.queryForMap("""
                    SELECT
                        map.id,
                        map.admission_year_id AS "admissionYearId",
                        ay.year AS "admissionYear",
                        map.major_id AS "majorId",
                        m.code AS "majorCode",
                        m.name AS "majorName",
                        map.program_id AS "programId",
                        p.name AS "programName",
                        map.total_quota AS "totalQuota",
                        map.tuition_fee AS "tuitionFee",
                        map.expected_cutoff AS "expectedCutoff",
                        map.application_open AS "applicationOpen",
                        map.notes
                    FROM hubt.major_admission_plans map
                    JOIN hubt.admission_years ay ON ay.id = map.admission_year_id
                    JOIN hubt.majors m ON m.id = map.major_id
                    LEFT JOIN hubt.programs p ON p.id = map.program_id
                    WHERE map.id = ?
                    """, id);
        } catch (EmptyResultDataAccessException ex) {
            throw notFound("Không tìm thấy kế hoạch tuyển sinh");
        }
    }

    private void updateCandidateProfile(UUID userId, Map<String, Object> body) {
        jdbcTemplate.update("""
                INSERT INTO hubt.candidate_profiles (user_id, candidate_code)
                SELECT ?, 'TS' || EXTRACT(YEAR FROM CURRENT_DATE)::int || LPAD(nextval('hubt.candidate_code_seq')::text, 5, '0')
                WHERE NOT EXISTS (SELECT 1 FROM hubt.candidate_profiles WHERE user_id = ?)
                """, userId, userId);

        Map<String, Object> current = getCandidate(userId);
        jdbcTemplate.update("""
                UPDATE hubt.candidate_profiles
                SET identity_number = ?, school_name = ?, province_code = ?, district_code = ?, graduation_year = ?,
                    education_level = ?, career_goal = ?, preferred_study_location = ?, updated_at = NOW()
                WHERE user_id = ?
                """,
                body.containsKey("identityNumber") ? optionalString(body, "identityNumber") : Objects.toString(current.get("identityNumber"), null),
                body.containsKey("schoolName") ? optionalString(body, "schoolName") : Objects.toString(current.get("schoolName"), null),
                body.containsKey("provinceCode") ? optionalString(body, "provinceCode") : Objects.toString(current.get("provinceCode"), null),
                body.containsKey("districtCode") ? optionalString(body, "districtCode") : Objects.toString(current.get("districtCode"), null),
                body.containsKey("graduationYear") ? optionalInt(body.get("graduationYear")) : optionalInt(current.get("graduationYear")),
                body.containsKey("educationLevel") ? optionalString(body, "educationLevel") : Objects.toString(current.get("educationLevel"), null),
                body.containsKey("careerGoal") ? optionalString(body, "careerGoal") : Objects.toString(current.get("careerGoal"), null),
                body.containsKey("preferredStudyLocation") ? optionalString(body, "preferredStudyLocation") : Objects.toString(current.get("preferredStudyLocation"), null),
                userId
        );

        BigDecimal completion = calculateProfileCompletion(userId);
        jdbcTemplate.update("UPDATE hubt.candidate_profiles SET profile_completion_percent = ? WHERE user_id = ?", completion, userId);
    }

    private BigDecimal calculateProfileCompletion(UUID userId) {
        Map<String, Object> row = jdbcTemplate.queryForMap("""
                SELECT u.full_name, u.phone, cp.identity_number, cp.school_name, cp.province_code,
                       cp.graduation_year, cp.education_level, cp.career_goal, cp.preferred_study_location
                FROM hubt.users u JOIN hubt.candidate_profiles cp ON cp.user_id = u.id
                WHERE u.id = ?
                """, userId);
        int total = row.size();
        long filled = row.values().stream().filter(v -> v != null && !v.toString().isBlank()).count();
        return BigDecimal.valueOf(filled * 100.0 / total).setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private UUID resolveUniversity(Object value) {
        UUID explicit = optionalUuid(value);
        if (explicit != null) return explicit;
        try {
            return jdbcTemplate.queryForObject(
                    "SELECT id FROM hubt.universities WHERE code = 'HUBT' AND deleted_at IS NULL LIMIT 1",
                    UUID.class
            );
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không tìm thấy university code HUBT");
        }
    }

    private void replaceRoles(UUID userId, UUID universityId, List<String> roles) {
        jdbcTemplate.update("UPDATE hubt.user_roles SET active = FALSE WHERE user_id = ?", userId);
        for (String roleCode : roles) {
            UUID roleId;
            try {
                roleId = jdbcTemplate.queryForObject(
                        "SELECT id FROM hubt.roles WHERE code = ? AND active = TRUE",
                        UUID.class,
                        roleCode.toUpperCase(Locale.ROOT)
                );
            } catch (EmptyResultDataAccessException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role không tồn tại: " + roleCode);
            }
            Integer exists = jdbcTemplate.queryForObject("""
                    SELECT COUNT(*) FROM hubt.user_roles
                    WHERE user_id = ? AND role_id = ? AND university_id IS NOT DISTINCT FROM ?
                    """, Integer.class, userId, roleId, universityId);
            if (exists != null && exists > 0) {
                jdbcTemplate.update("""
                        UPDATE hubt.user_roles
                        SET active = TRUE, expired_at = NULL, assigned_at = NOW()
                        WHERE user_id = ? AND role_id = ? AND university_id IS NOT DISTINCT FROM ?
                        """, userId, roleId, universityId);
            } else {
                jdbcTemplate.update("""
                        INSERT INTO hubt.user_roles (user_id, role_id, university_id, active)
                        VALUES (?, ?, ?, TRUE)
                        """, userId, roleId, universityId);
            }
        }
    }

    private boolean hasRole(UUID userId, String role) {
        Integer count = jdbcTemplate.queryForObject("""
                SELECT COUNT(*)
                FROM hubt.user_roles ur
                JOIN hubt.roles r ON r.id = ur.role_id
                WHERE ur.user_id = ? AND ur.active = TRUE AND r.code = ?
                """, Integer.class, userId, role);
        return count != null && count > 0;
    }

    private void ensureCandidateProfileIfNeeded(UUID userId, List<String> roles) {
        if (roles.stream().noneMatch(r -> "CANDIDATE".equalsIgnoreCase(r))) return;
        jdbcTemplate.update("""
                INSERT INTO hubt.candidate_profiles (user_id, candidate_code)
                SELECT ?, 'TS' || EXTRACT(YEAR FROM CURRENT_DATE)::int || LPAD(nextval('hubt.candidate_code_seq')::text, 5, '0')
                WHERE NOT EXISTS (SELECT 1 FROM hubt.candidate_profiles WHERE user_id = ?)
                """, userId, userId);
    }

    private Map<String, Object> page(List<Map<String, Object>> content, int page, int size, long total) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("content", content);
        result.put("number", page);
        result.put("size", size);
        result.put("totalElements", total);
        result.put("totalPages", Math.max(1, (int) Math.ceil(total / (double) size)));
        result.put("first", page == 0);
        result.put("last", page >= Math.max(0, (int) Math.ceil(total / (double) size) - 1));
        return result;
    }

    private long queryLong(String sql, Object... args) {
        Long value = jdbcTemplate.queryForObject(sql, Long.class, args);
        return value == null ? 0L : value;
    }

    private Object[] concat(Object[] base, Object... tail) {
        Object[] all = Arrays.copyOf(base, base.length + tail.length);
        System.arraycopy(tail, 0, all, base.length, tail.length);
        return all;
    }

    private String normalizeKeyword(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeOptional(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    private String like(String value) {
        return "%" + value + "%";
    }

    private String requiredString(Map<String, Object> body, String key) {
        String value = optionalString(body, key);
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, key + " không được để trống");
        }
        return value.trim();
    }

    private String optionalString(Map<String, Object> body, String key) {
        Object value = body.get(key);
        if (value == null) return null;
        String text = value.toString().trim();
        return text.isEmpty() ? null : text;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String valueOr(Map<String, Object> body, String key, Object fallback) {
        String value = optionalString(body, key);
        return value != null ? value : Objects.toString(fallback, "");
    }

    private List<String> stringList(Object value) {
        if (value == null) return new ArrayList<>();
        if (value instanceof Collection<?> collection) {
            return collection.stream().filter(Objects::nonNull).map(Object::toString).map(String::trim).filter(s -> !s.isEmpty()).toList();
        }
        String text = value.toString().trim();
        if (text.isEmpty()) return new ArrayList<>();
        return Arrays.stream(text.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    private UUID optionalUuid(Object value) {
        if (value == null || value.toString().isBlank()) return null;
        if (value instanceof UUID uuid) return uuid;
        return UUID.fromString(value.toString());
    }

    private UUID requiredUuid(Object value, String field) {
        UUID uuid = optionalUuid(value);
        if (uuid == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " không được để trống");
        return uuid;
    }

    private Integer optionalInt(Object value) {
        if (value == null || value.toString().isBlank()) return null;
        if (value instanceof Number n) return n.intValue();
        return Integer.parseInt(value.toString());
    }

    private int requiredInt(Object value, String field) {
        Integer number = optionalInt(value);
        if (number == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " không được để trống");
        return number;
    }

    private BigDecimal optionalBigDecimal(Object value) {
        if (value == null || value.toString().isBlank()) return null;
        if (value instanceof BigDecimal bd) return bd;
        if (value instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return new BigDecimal(value.toString());
    }

    private boolean booleanValue(Object value, boolean fallback) {
        if (value == null) return fallback;
        if (value instanceof Boolean b) return b;
        return Boolean.parseBoolean(value.toString());
    }

    private String validateUserStatus(String value, String fallback) {
        return validateSet(value, USER_STATUSES, fallback, "accountStatus");
    }

    private String validateSet(String value, Set<String> allowed, String fallback, String field) {
        String normalized = value == null || value.isBlank() ? fallback : value.trim().toUpperCase(Locale.ROOT);
        if (normalized == null || !allowed.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " không hợp lệ");
        }
        return normalized;
    }

    private void splitRoleCodes(Map<String, Object> row) {
        Object raw = row.remove("roleCodes");
        if (raw == null || raw.toString().isBlank()) row.put("roles", List.of());
        else row.put("roles", Arrays.stream(raw.toString().split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList());
    }

    private void copyIfPresent(Map<String, Object> source, Map<String, Object> target, String... keys) {
        for (String key : keys) if (source.containsKey(key)) target.put(key, source.get(key));
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
