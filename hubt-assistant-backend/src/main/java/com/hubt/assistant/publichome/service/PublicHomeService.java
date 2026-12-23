package com.hubt.assistant.publichome.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PublicHomeService {

    private final JdbcTemplate jdbcTemplate;

    public PublicHomeService(
            JdbcTemplate jdbcTemplate
    ) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, Object> getHomeData() {
        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "university",
                loadUniversity()
        );

        result.put(
                "stats",
                loadStats()
        );

        result.put(
                "admissionYears",
                loadAdmissionYears()
        );

        result.put(
                "admissionMethods",
                loadAdmissionMethods()
        );

        result.put(
                "featuredMajors",
                loadFeaturedMajors()
        );

        return result;
    }

    private Map<String, Object> loadUniversity() {
        try {
            List<Map<String, Object>> rows =
                    jdbcTemplate.queryForList("""
                            SELECT
                                id,
                                code,
                                name,
                                short_name AS "shortName",
                                description,
                                address,
                                email::text AS email,
                                phone,
                                website,
                                logo_url AS "logoUrl"
                            FROM hubt.universities
                            WHERE deleted_at IS NULL
                            ORDER BY
                                CASE
                                    WHEN UPPER(code) = 'HUBT'
                                        THEN 0
                                    WHEN UPPER(code) = 'TESTUNI'
                                        THEN 1
                                    ELSE 2
                                END
                            LIMIT 1
                            """);

            return rows.isEmpty()
                    ? Map.of()
                    : rows.get(0);
        } catch (Exception ignored) {
            return Map.of();
        }
    }

    private Map<String, Object> loadStats() {
        Map<String, Object> stats =
                new LinkedHashMap<>();

        stats.put(
                "activeMajors",
                safeCount("""
                        SELECT COUNT(*)
                        FROM hubt.majors
                        WHERE deleted_at IS NULL
                          AND status::text = 'ACTIVE'
                        """)
        );

        stats.put(
                "openAdmissionPlans",
                safeCount("""
                        SELECT COUNT(*)
                        FROM hubt.major_admission_plans
                        WHERE application_open = TRUE
                        """)
        );

        stats.put(
                "activeAdmissionMethods",
                safeCount("""
                        SELECT COUNT(*)
                        FROM hubt.admission_methods
                        WHERE status::text = 'ACTIVE'
                        """)
        );

        stats.put(
                "subjectCombinations",
                safeCount("""
                        SELECT COUNT(*)
                        FROM hubt.subject_combos
                        """)
        );

        stats.put(
                "publishedDiscTests",
                safeCount("""
                        SELECT COUNT(*)
                        FROM hubt.tests
                        WHERE test_type::text = 'DISC'
                          AND status::text = 'PUBLISHED'
                        """)
        );

        stats.put(
                "candidateProfiles",
                safeCount("""
                        SELECT COUNT(*)
                        FROM hubt.candidate_profiles
                        """)
        );

        stats.put(
                "aiSessions",
                safeCount("""
                        SELECT COUNT(*)
                        FROM hubt.chat_sessions
                        """)
        );

        return stats;
    }

    private List<Map<String, Object>>
    loadAdmissionYears() {
        try {
            return jdbcTemplate.queryForList("""
                    SELECT
                        id,
                        year,
                        name,
                        status::text AS status
                    FROM hubt.admission_years
                    ORDER BY year DESC
                    LIMIT 8
                    """);
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private List<Map<String, Object>>
    loadAdmissionMethods() {
        try {
            return jdbcTemplate.queryForList("""
                    SELECT
                        id,
                        code,
                        name
                    FROM hubt.admission_methods
                    WHERE status::text = 'ACTIVE'
                    ORDER BY name
                    """);
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private List<Map<String, Object>>
    loadFeaturedMajors() {
        try {
            /*
             * Bản có major_home_display:
             * Admin quyết định ngành nào lên Home,
             * thứ tự, màu, title, badge và ảnh.
             *
             * LEFT JOIN LATERAL giúp ngành vẫn hiện
             * ngay cả khi chưa có kế hoạch tuyển sinh.
             */
            return jdbcTemplate.queryForList("""
                    SELECT
                        m.id AS "majorId",
                        m.code AS "majorCode",
                        COALESCE(
                            d.display_title,
                            m.name
                        ) AS "majorName",
                        m.name AS "originalMajorName",
                        f.name AS "facultyName",
                        m.degree_level::text AS "degreeLevel",
                        m.duration_years AS "durationYears",
                        m.description AS description,

                        COALESCE(
                            d.image_url,
                            m.thumbnail_url
                        ) AS "thumbnailUrl",

                        COALESCE(
                            d.featured,
                            TRUE
                        ) AS featured,

                        COALESCE(
                            d.display_order,
                            999
                        ) AS "displayOrder",

                        d.short_description
                            AS "shortDescription",

                        d.badge_text
                            AS "badgeText",

                        COALESCE(
                            d.accent_tone,
                            'green'
                        ) AS "accentTone",

                        lp.id AS "planId",
                        lp.total_quota AS "totalQuota",
                        lp.tuition_fee AS "tuitionFee",
                        lp.expected_cutoff AS "expectedCutoff",
                        lp.application_open AS "applicationOpen",
                        lp.admission_year_id
                            AS "admissionYearId",
                        lp.admission_year
                            AS "admissionYear",

                        pr.id AS "programId",
                        pr.code AS "programCode",
                        pr.name AS "programName"

                    FROM hubt.majors m

                    LEFT JOIN hubt.major_home_display d
                        ON d.major_id = m.id

                    LEFT JOIN hubt.faculties f
                        ON f.id = m.faculty_id

                    LEFT JOIN LATERAL (
                        SELECT
                            p.id,
                            p.major_id,
                            p.program_id,
                            p.total_quota,
                            p.tuition_fee,
                            p.expected_cutoff,
                            p.application_open,
                            p.admission_year_id,
                            ay.year AS admission_year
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
                      AND COALESCE(
                            d.featured,
                            TRUE
                          ) = TRUE

                    ORDER BY
                        COALESCE(
                            d.display_order,
                            999
                        ),
                        m.name

                    LIMIT 8
                    """);
        } catch (Exception ignored) {
            /*
             * Fallback nếu user chưa chạy SQL
             * major_home_display. Vẫn trả tất cả
             * ngành ACTIVE thay vì làm Home trống.
             */
            try {
                return jdbcTemplate.queryForList("""
                        SELECT
                            m.id AS "majorId",
                            m.code AS "majorCode",
                            m.name AS "majorName",
                            f.name AS "facultyName",
                            m.degree_level::text
                                AS "degreeLevel",
                            m.duration_years
                                AS "durationYears",
                            m.description
                                AS description,
                            m.thumbnail_url
                                AS "thumbnailUrl",

                            TRUE AS featured,
                            999 AS "displayOrder",
                            NULL::text
                                AS "shortDescription",
                            NULL::text
                                AS "badgeText",
                            'green'::text
                                AS "accentTone",

                            lp.id AS "planId",
                            lp.total_quota
                                AS "totalQuota",
                            lp.tuition_fee
                                AS "tuitionFee",
                            lp.expected_cutoff
                                AS "expectedCutoff",
                            lp.application_open
                                AS "applicationOpen",
                            lp.admission_year_id
                                AS "admissionYearId",
                            lp.admission_year
                                AS "admissionYear",

                            pr.id AS "programId",
                            pr.code AS "programCode",
                            pr.name AS "programName"

                        FROM hubt.majors m

                        LEFT JOIN hubt.faculties f
                            ON f.id = m.faculty_id

                        LEFT JOIN LATERAL (
                            SELECT
                                p.id,
                                p.major_id,
                                p.program_id,
                                p.total_quota,
                                p.tuition_fee,
                                p.expected_cutoff,
                                p.application_open,
                                p.admission_year_id,
                                ay.year
                                    AS admission_year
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

                        ORDER BY m.name

                        LIMIT 8
                        """);
            } catch (Exception ignoredAgain) {
                return List.of();
            }
        }
    }

    private long safeCount(String sql) {
        try {
            Long value =
                    jdbcTemplate.queryForObject(
                            sql,
                            Long.class
                    );

            return value == null
                    ? 0L
                    : value;
        } catch (Exception ignored) {
            return 0L;
        }
    }
}
