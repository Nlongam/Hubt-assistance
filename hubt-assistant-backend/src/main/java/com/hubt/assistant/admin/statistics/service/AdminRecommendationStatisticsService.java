package com.hubt.assistant.admin.statistics.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminRecommendationStatisticsService {

    private final JdbcTemplate jdbcTemplate;

    public AdminRecommendationStatisticsService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, Object> getRecommendationStatistics() {

        Map<String, Object> result = new LinkedHashMap<>();

        boolean runsTableExists = tableExists("recommendation_runs");
        boolean recommendationsTableExists = tableExists("major_recommendations");

        result.put(
                "recommendationTablesReady",
                runsTableExists && recommendationsTableExists
        );

        if (!runsTableExists || !recommendationsTableExists) {
            result.put("total", 0L);
            result.put("runs", 0L);
            result.put("averageScore", 0.0);
            result.put("discMatched", 0L);
            result.put("explained", 0L);
            result.put("recommendations", List.of());
            result.put(
                    "message",
                    "Chưa có đủ bảng recommendation_runs / major_recommendations trong schema hubt."
            );
            return result;
        }

        Long totalRecommendations = queryLong(
                """
                SELECT COUNT(*)
                FROM hubt.major_recommendations
                """
        );

        Long totalRuns = queryLong(
                """
                SELECT COUNT(*)
                FROM hubt.recommendation_runs
                """
        );

        Double averageScore = queryDouble(
                """
                SELECT COALESCE(AVG(total_score), 0)
                FROM hubt.major_recommendations
                """
        );

        Long discMatched = queryLong(
                """
                SELECT COUNT(*)
                FROM hubt.major_recommendations
                WHERE disc_score IS NOT NULL
                """
        );

        Long explained = queryLong(
                """
                SELECT COUNT(*)
                FROM hubt.major_recommendations
                WHERE explanation IS NOT NULL
                  AND BTRIM(explanation) <> ''
                """
        );

        List<Map<String, Object>> items = jdbcTemplate.queryForList(
                """
                SELECT
                    rr.id AS "recommendationRunId",
                    rr.candidate_id AS "candidateId",
                    COALESCE(
                        NULLIF(BTRIM(u.full_name), ''),
                        u.email::text
                    ) AS "candidateName",
                    u.email::text AS "candidateEmail",

                    mr.major_id AS "majorId",
                    m.code AS "majorCode",
                    m.name AS "majorName",

                    mr.total_score AS "totalScore",
                    mr.rank_position AS "rankPosition",

                    mr.disc_score AS "discScore",
                    mr.academic_score AS "academicScore",
                    mr.interest_score AS "interestScore",
                    mr.career_goal_score AS "careerGoalScore",
                    mr.admission_compatibility_score AS "admissionScore",

                    mr.explanation AS "explanation",
                    rr.generated_at AS "generatedAt",

                    CASE
                        WHEN mr.explanation IS NOT NULL
                             AND BTRIM(mr.explanation) <> ''
                        THEN 'COMPLETED'
                        ELSE 'GENERATED'
                    END AS "status"

                FROM hubt.recommendation_runs rr
                JOIN hubt.major_recommendations mr
                  ON mr.recommendation_run_id = rr.id
                JOIN hubt.users u
                  ON u.id = rr.candidate_id
                JOIN hubt.majors m
                  ON m.id = mr.major_id

                ORDER BY
                    rr.generated_at DESC,
                    mr.rank_position ASC

                LIMIT 100
                """
        );

        result.put("total", totalRecommendations);
        result.put("runs", totalRuns);
        result.put("averageScore", round2(averageScore));
        result.put("discMatched", discMatched);
        result.put("explained", explained);
        result.put("recommendations", items);

        return result;
    }

    private boolean tableExists(String tableName) {
        Boolean exists = jdbcTemplate.queryForObject(
                """
                SELECT EXISTS (
                    SELECT 1
                    FROM information_schema.tables
                    WHERE table_schema = 'hubt'
                      AND table_name = ?
                )
                """,
                Boolean.class,
                tableName
        );

        return Boolean.TRUE.equals(exists);
    }

    private Long queryLong(String sql) {
        Long value = jdbcTemplate.queryForObject(sql, Long.class);
        return value == null ? 0L : value;
    }

    private Double queryDouble(String sql) {
        BigDecimal value = jdbcTemplate.queryForObject(sql, BigDecimal.class);
        return value == null ? 0.0 : value.doubleValue();
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
