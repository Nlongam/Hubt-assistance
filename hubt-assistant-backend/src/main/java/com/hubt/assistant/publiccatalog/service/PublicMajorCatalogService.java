package com.hubt.assistant.publiccatalog.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class PublicMajorCatalogService {

    private final JdbcTemplate jdbc;

    public PublicMajorCatalogService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> list(String keyword) {
        var rows = loadList(keyword);
        rows.forEach(row -> OfficialHubtCatalog.enrich(row, "majorCode"));
        return rows;
    }

    private List<Map<String, Object>> loadList(String keyword) {
        String q = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        String like = "%" + q + "%";

        try {
            return jdbc.queryForList("""
                    SELECT
                        m.id AS "majorId",
                        m.code AS "majorCode",
                        m.name AS "majorName",
                        m.description,
                        m.learning_outcomes AS "learningOutcomes",
                        m.career_opportunities AS "careerOpportunities",
                        m.required_skills AS "requiredSkills",
                        m.duration_years AS "durationYears",
                        m.degree_level::text AS "degreeLevel",
                        f.id AS "facultyId",
                        f.name AS "facultyName",

                        COALESCE(
                            d.image_url,
                            m.thumbnail_url
                        ) AS "thumbnailUrl",

                        COALESCE(
                            d.display_title,
                            m.name
                        ) AS "displayTitle",

                        d.short_description AS "shortDescription",
                        d.badge_text AS "badgeText",
                        COALESCE(
                            d.accent_tone,
                            'green'
                        ) AS "accentTone",
                        COALESCE(
                            d.display_order,
                            999
                        ) AS "displayOrder",

                        lp.id AS "planId",
                        lp.admission_year_id AS "admissionYearId",
                        lp.admission_year AS "admissionYear",
                        lp.total_quota AS "totalQuota",
                        lp.tuition_fee AS "tuitionFee",
                        lp.expected_cutoff AS "expectedCutoff",
                        lp.application_open AS "applicationOpen",
                        pr.name AS "programName"

                    FROM hubt.majors m

                    LEFT JOIN hubt.faculties f
                        ON f.id = m.faculty_id

                    LEFT JOIN hubt.major_home_display d
                        ON d.major_id = m.id

                    LEFT JOIN LATERAL (
                        SELECT
                            p.id,
                            p.admission_year_id,
                            ay.year AS admission_year,
                            p.program_id,
                            p.total_quota,
                            p.tuition_fee,
                            p.expected_cutoff,
                            p.application_open
                        FROM hubt.major_admission_plans p
                        JOIN hubt.admission_years ay
                            ON ay.id = p.admission_year_id
                        WHERE p.major_id = m.id
                        ORDER BY
                            p.application_open DESC,
                            ay.year DESC
                        LIMIT 1
                    ) lp ON TRUE

                    LEFT JOIN hubt.programs pr
                        ON pr.id = lp.program_id

                    WHERE m.deleted_at IS NULL
                      AND m.status::text = 'ACTIVE'
                      AND m.university_id IN (SELECT id FROM hubt.universities WHERE upper(code)='HUBT')
                      AND (
                          ? = ''
                          OR LOWER(m.name) LIKE ?
                          OR LOWER(m.code) LIKE ?
                      )

                    ORDER BY
                        COALESCE(d.display_order, 999),
                        m.name
                    """,
                    q,
                    like,
                    like
            );
        } catch (Exception ex) {
            /*
             * Fallback nếu major_home_display chưa được tạo.
             * Danh sách ngành public vẫn phải hoạt động.
             */
            return jdbc.queryForList("""
                    SELECT
                        m.id AS "majorId",
                        m.code AS "majorCode",
                        m.name AS "majorName",
                        m.description,
                        m.learning_outcomes AS "learningOutcomes",
                        m.career_opportunities AS "careerOpportunities",
                        m.required_skills AS "requiredSkills",
                        m.duration_years AS "durationYears",
                        m.degree_level::text AS "degreeLevel",
                        f.id AS "facultyId",
                        f.name AS "facultyName",
                        m.thumbnail_url AS "thumbnailUrl",
                        m.name AS "displayTitle",
                        NULL::text AS "shortDescription",
                        NULL::text AS "badgeText",
                        'green'::text AS "accentTone",
                        999 AS "displayOrder"
                    FROM hubt.majors m
                    LEFT JOIN hubt.faculties f
                        ON f.id = m.faculty_id
                    WHERE m.deleted_at IS NULL
                      AND m.status::text = 'ACTIVE'
                      AND m.university_id IN (SELECT id FROM hubt.universities WHERE upper(code)='HUBT')
                      AND (
                          ? = ''
                          OR LOWER(m.name) LIKE ?
                          OR LOWER(m.code) LIKE ?
                      )
                    ORDER BY m.name
                    """,
                    q,
                    like,
                    like
            );
        }
    }

    public Map<String, Object> detail(
            UUID majorId,
            UUID requestedAdmissionYearId
    ) {
        Map<String, Object> major = requireMajor(majorId);
        UUID universityId = (UUID) major.get("universityId");

        List<Map<String, Object>> years = jdbc.queryForList("""
                SELECT
                    id,
                    year,
                    name,
                    status::text AS status,
                    start_date AS "startDate",
                    end_date AS "endDate"
                FROM hubt.admission_years
                WHERE university_id = ?
                ORDER BY
                    CASE
                        WHEN status::text = 'OPEN' THEN 0
                        ELSE 1
                    END,
                    year DESC
                """,
                universityId
        );

        UUID selectedYearId = requestedAdmissionYearId;

        if (selectedYearId != null) {
            final UUID requestedYearId = selectedYearId;

            boolean valid = years.stream()
                    .anyMatch(
                            year ->
                                    requestedYearId.equals(
                                            year.get("id")
                                    )
                    );

            if (!valid) {
                /*
                 * Không ném lỗi làm vỡ page nữa.
                 * Nếu URL còn admissionYearId cũ/sai,
                 * tự chuyển sang năm hợp lệ của trường.
                 */
                selectedYearId = null;
            }
        }

        if (selectedYearId == null && !years.isEmpty()) {
            selectedYearId = (UUID) years.get(0).get("id");
        }

        Map<String, Object> selectedYear = null;

        if (selectedYearId != null) {
            final UUID finalSelectedYearId = selectedYearId;

            selectedYear = years.stream()
                    .filter(
                            year ->
                                    finalSelectedYearId.equals(
                                            year.get("id")
                                    )
                    )
                    .findFirst()
                    .orElse(null);
        }

        List<Map<String, Object>> plans =
                selectedYearId == null
                        ? List.of()
                        : loadPlans(
                                majorId,
                                selectedYearId
                        );

        Map<String, Object> result =
                new LinkedHashMap<>();

        /*
         * Không trả universityId ra frontend nếu không cần,
         * nhưng giữ major data đầy đủ.
         */
        Map<String, Object> publicMajor =
                new LinkedHashMap<>(major);

        publicMajor.remove("universityId");
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM hubt.universities WHERE id=? AND upper(code)='HUBT')",Boolean.class,universityId))) {
            OfficialHubtCatalog.enrich(publicMajor,"code");
        }

        result.put("major", publicMajor);
        result.put("availableYears", years);
        result.put("selectedAdmissionYear", selectedYear);
        result.put("plans", plans);

        return result;
    }

    private Map<String, Object> requireMajor(UUID majorId) {
        List<Map<String, Object>> rows =
                jdbc.queryForList("""
                        SELECT
                            m.id,
                            m.university_id AS "universityId",
                            m.code,
                            m.name,
                            m.degree_level::text AS "degreeLevel",
                            m.duration_years AS "durationYears",
                            m.description,
                            m.learning_outcomes AS "learningOutcomes",
                            m.career_opportunities AS "careerOpportunities",
                            m.required_skills AS "requiredSkills",

                            COALESCE(
                                d.image_url,
                                m.thumbnail_url
                            ) AS "thumbnailUrl",

                            f.id AS "facultyId",
                            f.name AS "facultyName",

                            COALESCE(
                                d.display_title,
                                m.name
                            ) AS "displayTitle",

                            d.short_description AS "shortDescription",
                            d.badge_text AS "badgeText",
                            COALESCE(
                                d.accent_tone,
                                'green'
                            ) AS "accentTone"

                        FROM hubt.majors m

                        LEFT JOIN hubt.faculties f
                            ON f.id = m.faculty_id

                        LEFT JOIN hubt.major_home_display d
                            ON d.major_id = m.id

                        WHERE m.id = ?
                          AND m.deleted_at IS NULL
                          AND m.status::text = 'ACTIVE'
                        LIMIT 1
                        """,
                        majorId
                );

        if (rows.isEmpty()) {
            throw new IllegalArgumentException(
                    "Không tìm thấy ngành học."
            );
        }

        return rows.get(0);
    }

    private List<Map<String, Object>> loadPlans(
            UUID majorId,
            UUID admissionYearId
    ) {
        List<Map<String, Object>> plans =
                jdbc.queryForList("""
                        SELECT
                            p.id,
                            p.admission_year_id AS "admissionYearId",
                            ay.year,
                            ay.name AS "admissionYearName",

                            p.program_id AS "programId",
                            pr.code AS "programCode",
                            pr.name AS "programName",

                            p.total_quota AS "totalQuota",
                            p.tuition_fee AS "tuitionFee",
                            p.expected_cutoff AS "expectedCutoff",
                            p.application_open AS "applicationOpen",
                            p.notes

                        FROM hubt.major_admission_plans p

                        JOIN hubt.admission_years ay
                            ON ay.id = p.admission_year_id

                        LEFT JOIN hubt.programs pr
                            ON pr.id = p.program_id

                        WHERE p.major_id = ?
                          AND p.admission_year_id = ?

                        ORDER BY
                            p.application_open DESC,
                            pr.name NULLS FIRST
                        """,
                        majorId,
                        admissionYearId
                );

        for (Map<String, Object> plan : plans) {
            UUID planId = (UUID) plan.get("id");

            plan.put(
                    "methods",
                    jdbc.queryForList("""
                            SELECT
                                mam.id,
                                am.id AS "methodId",
                                am.code AS "methodCode",
                                am.name AS "methodName",
                                mam.quota,
                                mam.minimum_score AS "minimumScore",
                                mam.status::text AS status
                            FROM hubt.major_admission_methods mam
                            JOIN hubt.admission_methods am
                                ON am.id = mam.admission_method_id
                            WHERE mam.major_admission_plan_id = ?
                              AND mam.status::text = 'ACTIVE'
                            ORDER BY am.name
                            """,
                            planId
                    )
            );
        }

        return plans;
    }
}
