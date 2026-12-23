package com.hubt.assistant.candidate.disc.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class CandidateDiscService {

    private final JdbcTemplate jdbc;

    public CandidateDiscService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> activeTest() {
        List<Map<String, Object>> tests = jdbc.queryForList("""
                SELECT id, code, name, version, description,
                       scoring_method AS "scoringMethod",
                       duration_minutes AS "durationMinutes",
                       status::text AS status,
                       published_at AS "publishedAt"
                FROM hubt.tests
                WHERE test_type::text = 'DISC'
                  AND status::text = 'PUBLISHED'
                ORDER BY published_at DESC NULLS LAST, version DESC
                LIMIT 1
                """);

        if (tests.isEmpty()) {
            throw new IllegalStateException("Chưa có bài DISC nào được công bố.");
        }

        Map<String, Object> test = new LinkedHashMap<>(tests.get(0));
        UUID testId = (UUID) test.get("id");

        List<Map<String, Object>> questions = jdbc.queryForList("""
                SELECT id,
                       content,
                       question_type::text AS "questionType",
                       display_order AS "displayOrder",
                       required
                FROM hubt.test_questions
                WHERE test_id = ?
                  AND status::text = 'ACTIVE'
                ORDER BY display_order
                """, testId);

        for (Map<String, Object> q : questions) {
            UUID questionId = (UUID) q.get("id");
            q.put("choices", jdbc.queryForList("""
                    SELECT id,
                           content,
                           value,
                           dimension_code AS "dimensionCode",
                           display_order AS "displayOrder"
                    FROM hubt.test_choices
                    WHERE question_id = ?
                    ORDER BY display_order
                    """, questionId));
        }

        test.put("questions", questions);
        test.put("questionCount", questions.size());
        return test;
    }

    public Map<String, Object> latestResult(UUID userId) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT ds.attempt_id AS "attemptId",
                       ta.test_id AS "testId",
                       t.name AS "testName",
                       ta.submitted_at AS "submittedAt",
                       ds.d_score AS "dScore",
                       ds.i_score AS "iScore",
                       ds.s_score AS "sScore",
                       ds.c_score AS "cScore",
                       ds.primary_type AS "primaryType",
                       ds.secondary_type AS "secondaryType",
                       ds.profile_code AS "profileCode",
                       ds.interpretation,
                       ds.scoring_version AS "scoringVersion"
                FROM hubt.disc_scores ds
                JOIN hubt.test_attempts ta ON ta.id = ds.attempt_id
                JOIN hubt.tests t ON t.id = ta.test_id
                WHERE ta.user_id = ?
                  AND ta.status::text = 'COMPLETED'
                ORDER BY ta.submitted_at DESC NULLS LAST,
                         ds.created_at DESC
                LIMIT 1
                """, userId);

        if (rows.isEmpty()) {
            return Map.of(
                    "found", false,
                    "message", "Bạn chưa hoàn thành bài DISC nào."
            );
        }

        Map<String, Object> result = new LinkedHashMap<>(rows.get(0));
        result.put("found", true);
        return result;
    }

    @Transactional
    public Map<String, Object> start(UUID userId) {
        Map<String, Object> test = activeTest();
        UUID testId = (UUID) test.get("id");

        if (((Number) test.get("questionCount")).intValue() == 0) {
            throw new IllegalStateException("Bài DISC chưa có câu hỏi.");
        }

        List<Map<String, Object>> existing = jdbc.queryForList("""
                SELECT id,
                       test_id AS "testId",
                       test_version AS "testVersion",
                       started_at AS "startedAt",
                       completion_percent AS "completionPercent"
                FROM hubt.test_attempts
                WHERE user_id = ?
                  AND test_id = ?
                  AND status::text = 'IN_PROGRESS'
                ORDER BY started_at DESC
                LIMIT 1
                """, userId, testId);

        if (!existing.isEmpty()) {
            Map<String,Object> resumed = new LinkedHashMap<>(existing.get(0));
            resumed.put("answers", jdbc.queryForList("""
                    SELECT a.question_id AS "questionId", a.choice_id AS "choiceId"
                    FROM hubt.test_attempt_answers a
                    JOIN hubt.test_questions q ON q.id=a.question_id
                    WHERE a.attempt_id=? AND q.test_id=? AND q.status::text='ACTIVE'
                    ORDER BY q.display_order
                    """, resumed.get("id"), testId));
            return resumed;
        }

        return jdbc.queryForMap("""
                INSERT INTO hubt.test_attempts(
                    user_id,
                    test_id,
                    test_version,
                    status,
                    completion_percent
                )
                VALUES (?, ?, ?, 'IN_PROGRESS', 0)
                RETURNING id,
                          test_id AS "testId",
                          test_version AS "testVersion",
                          started_at AS "startedAt",
                          completion_percent AS "completionPercent"
                """,
                userId,
                testId,
                ((Number) test.get("version")).intValue()
        );
    }

    @Transactional
    public Map<String, Object> answer(
            UUID attemptId,
            UUID userId,
            UUID questionId,
            UUID choiceId
    ) {
        ownedAttempt(attemptId, userId, true);

        Integer valid = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM hubt.test_attempts ta
                JOIN hubt.test_questions tq
                  ON tq.test_id = ta.test_id
                 AND tq.id = ?
                JOIN hubt.test_choices tc
                  ON tc.question_id = tq.id
                 AND tc.id = ?
                WHERE ta.id = ?
                  AND ta.user_id = ?
                """,
                Integer.class,
                questionId,
                choiceId,
                attemptId,
                userId
        );

        if (valid == null || valid == 0) {
            throw new IllegalArgumentException(
                    "Câu hỏi hoặc lựa chọn không thuộc bài DISC hiện tại."
            );
        }

        jdbc.update("""
                INSERT INTO hubt.test_attempt_answers(
                    attempt_id,
                    question_id,
                    choice_id,
                    answered_at
                )
                VALUES (?, ?, ?, NOW())
                ON CONFLICT (attempt_id, question_id)
                DO UPDATE SET
                    choice_id = EXCLUDED.choice_id,
                    raw_value = NULL,
                    answered_at = NOW()
                """,
                attemptId,
                questionId,
                choiceId
        );

        BigDecimal completion = jdbc.queryForObject("""
                SELECT CASE
                    WHEN total.cnt = 0 THEN 0::numeric
                    ELSE ROUND(
                        (answered.cnt::numeric / total.cnt::numeric) * 100,
                        2
                    )
                END
                FROM (
                    SELECT COUNT(*) cnt
                    FROM hubt.test_questions tq
                    JOIN hubt.test_attempts ta
                      ON ta.test_id = tq.test_id
                    WHERE ta.id = ?
                      AND tq.status::text = 'ACTIVE'
                ) total,
                (
                    SELECT COUNT(*) cnt
                    FROM hubt.test_attempt_answers
                    WHERE attempt_id = ?
                ) answered
                """,
                BigDecimal.class,
                attemptId,
                attemptId
        );

        BigDecimal safeCompletion =
                completion == null ? BigDecimal.ZERO : completion;

        jdbc.update("""
                UPDATE hubt.test_attempts
                SET completion_percent = ?
                WHERE id = ?
                """,
                safeCompletion,
                attemptId
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("attemptId", attemptId);
        result.put("questionId", questionId);
        result.put("choiceId", choiceId);
        result.put("completionPercent", safeCompletion);
        return result;
    }

    @Transactional
    public Map<String, Object> submit(UUID attemptId, UUID userId) {
        ownedAttempt(attemptId, userId, true);

        Integer missing = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM hubt.test_questions q
                JOIN hubt.test_attempts a
                  ON a.test_id = q.test_id
                WHERE a.id = ?
                  AND q.status::text = 'ACTIVE'
                  AND q.required = TRUE
                  AND NOT EXISTS (
                      SELECT 1
                      FROM hubt.test_attempt_answers aa
                      WHERE aa.attempt_id = a.id
                        AND aa.question_id = q.id
                  )
                """,
                Integer.class,
                attemptId
        );

        if (missing != null && missing > 0) {
            throw new IllegalStateException(
                    "Bạn còn " + missing + " câu bắt buộc chưa trả lời."
            );
        }

        /*
         * Không dùng JdbcTemplate.query(... lambda ...) ở đây.
         * Với một số phiên bản Spring, lambda có thể khớp đồng thời
         * RowCallbackHandler và ResultSetExtractor => ambiguous compile.
         * queryForList tránh hoàn toàn lỗi đó.
         */
        List<Map<String, Object>> scoreRows = jdbc.queryForList("""
                SELECT UPPER(COALESCE(c.dimension_code, '')) AS dim,
                       COALESCE(SUM(COALESCE(c.value, 1)), 0) AS score
                FROM hubt.test_attempt_answers a
                JOIN hubt.test_choices c
                  ON c.id = a.choice_id
                WHERE a.attempt_id = ?
                GROUP BY UPPER(COALESCE(c.dimension_code, ''))
                """,
                attemptId
        );

        Map<String, BigDecimal> raw = new HashMap<>();

        for (Map<String, Object> row : scoreRows) {
            String dimension =
                    String.valueOf(row.getOrDefault("dim", ""))
                            .trim()
                            .toUpperCase(Locale.ROOT);

            Object value = row.get("score");
            BigDecimal score = value == null
                    ? BigDecimal.ZERO
                    : new BigDecimal(value.toString());

            if (List.of("D", "I", "S", "C").contains(dimension)) {
                raw.put(dimension, score);
            }
        }

        BigDecimal total = raw.values()
                .stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (total.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException(
                    "Không có dữ liệu chấm điểm DISC hợp lệ. " +
                    "Hãy kiểm tra dimension_code D/I/S/C và value của các lựa chọn."
            );
        }

        Map<String, BigDecimal> pct = new LinkedHashMap<>();

        for (String key : List.of("D", "I", "S", "C")) {
            BigDecimal value = raw.getOrDefault(key, BigDecimal.ZERO);

            pct.put(
                    key,
                    value
                            .multiply(BigDecimal.valueOf(100))
                            .divide(total, 2, RoundingMode.HALF_UP)
            );
        }

        List<String> order = new ArrayList<>(pct.keySet());
        order.sort((a, b) -> pct.get(b).compareTo(pct.get(a)));

        String primary = order.get(0);
        String secondary = order.get(1);
        String interpretation = interpretation(primary);

        jdbc.update("""
                INSERT INTO hubt.disc_scores(
                    attempt_id,
                    d_score,
                    i_score,
                    s_score,
                    c_score,
                    primary_type,
                    secondary_type,
                    profile_code,
                    interpretation,
                    scoring_version
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (attempt_id)
                DO UPDATE SET
                    d_score = EXCLUDED.d_score,
                    i_score = EXCLUDED.i_score,
                    s_score = EXCLUDED.s_score,
                    c_score = EXCLUDED.c_score,
                    primary_type = EXCLUDED.primary_type,
                    secondary_type = EXCLUDED.secondary_type,
                    profile_code = EXCLUDED.profile_code,
                    interpretation = EXCLUDED.interpretation,
                    scoring_version = EXCLUDED.scoring_version
                """,
                attemptId,
                pct.get("D"),
                pct.get("I"),
                pct.get("S"),
                pct.get("C"),
                primary,
                secondary,
                primary + secondary,
                interpretation,
                "HUBT-DISC-1.1"
        );

        jdbc.update("""
                UPDATE hubt.test_attempts
                SET status = 'COMPLETED',
                    submitted_at = NOW(),
                    completion_percent = 100,
                    total_score = 100
                WHERE id = ?
                """,
                attemptId
        );

        return latestResult(userId);
    }

    private void ownedAttempt(
            UUID attemptId,
            UUID userId,
            boolean inProgress
    ) {
        String extra = inProgress
                ? " AND status::text = 'IN_PROGRESS'"
                : "";

        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) " +
                "FROM hubt.test_attempts " +
                "WHERE id = ? AND user_id = ?" +
                extra,
                Integer.class,
                attemptId,
                userId
        );

        if (count == null || count == 0) {
            throw new IllegalArgumentException(
                    "Không tìm thấy lượt làm DISC hợp lệ của bạn."
            );
        }
    }

    private String interpretation(String type) {
        return switch (type) {
            case "D" ->
                    "Bạn thiên về chủ động, quyết đoán, thích thử thách và tập trung vào kết quả.";
            case "I" ->
                    "Bạn thiên về giao tiếp, tạo ảnh hưởng, kết nối và truyền cảm hứng cho người khác.";
            case "S" ->
                    "Bạn thiên về ổn định, kiên nhẫn, hợp tác và duy trì nhịp làm việc bền vững.";
            default ->
                    "Bạn thiên về phân tích, chính xác, logic, tiêu chuẩn và chú ý đến chi tiết.";
        };
    }
}
