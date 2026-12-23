package com.hubt.assistant.chat.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ChatContextService {

    private final JdbcTemplate jdbc;

    public ChatContextService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public String build(UUID userId) {
        StringBuilder out = new StringBuilder();

        out.append("""
                Vai trò: HUBT Assistant - trợ lý tư vấn tuyển sinh và định hướng ngành của
                Trường Đại học Kinh doanh và Công nghệ Hà Nội.
                Chỉ coi dữ liệu được truy xuất từ HUBT là dữ liệu thực tế của hệ thống.
                Nếu một số liệu không có trong dữ liệu HUBT, hãy nói rõ là chưa được cập nhật.
                Điểm gợi ý ngành chỉ là điểm định hướng tham khảo, không phải xác suất trúng tuyển. Nếu chưa tính lại sau khi cập nhật hồ sơ, cần nhắc người dùng tạo lại gợi ý.
                """);

        appendCandidateProfile(out, userId);
        appendAcademic(out, userId);
        appendInterests(out, userId);
        appendDisc(out, userId);
        appendRecommendations(out, userId);

        return out.toString().trim();
    }

    private void appendCandidateProfile(StringBuilder out, UUID userId) {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList("""
                    SELECT school_name,
                           graduation_year,
                           education_level,
                           career_goal,
                           preferred_study_location
                    FROM hubt.candidate_profiles
                    WHERE user_id = ?
                    LIMIT 1
                    """, userId);

            if (rows.isEmpty()) {
                return;
            }

            Map<String, Object> p = rows.get(0);
            List<String> fields = new ArrayList<>();

            add(fields, "Trường THPT", p.get("school_name"));
            add(fields, "Năm tốt nghiệp", p.get("graduation_year"));
            add(fields, "Trình độ", p.get("education_level"));
            add(fields, "Mục tiêu nghề nghiệp", p.get("career_goal"));
            add(fields, "Khu vực muốn học", p.get("preferred_study_location"));

            if (!fields.isEmpty()) {
                out.append("\nHồ sơ thí sinh hiện có:\n- ")
                        .append(String.join("\n- ", fields))
                        .append('\n');
            }
        } catch (Exception ignored) {
        }
    }

    private void appendAcademic(StringBuilder out, UUID userId) {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList("""
                    SELECT version,
                           math_score,
                           literature_score,
                           foreign_language_score,
                           physics_score,
                           chemistry_score,
                           natural_science_score,
                           social_science_score,
                           technology_score,
                           average_score
                    FROM hubt.candidate_academic_profiles
                    WHERE candidate_id = ?
                    ORDER BY version DESC
                    LIMIT 1
                    """, userId);

            if (rows.isEmpty()) {
                return;
            }

            Map<String, Object> a = rows.get(0);
            List<String> fields = new ArrayList<>();

            add(fields, "Điểm trung bình", a.get("average_score"));
            add(fields, "Toán", a.get("math_score"));
            add(fields, "Ngữ văn", a.get("literature_score"));
            add(fields, "Ngoại ngữ", a.get("foreign_language_score"));
            add(fields, "Vật lý", a.get("physics_score"));
            add(fields, "Hóa học", a.get("chemistry_score"));
            add(fields, "Khoa học tự nhiên", a.get("natural_science_score"));
            add(fields, "Khoa học xã hội", a.get("social_science_score"));
            add(fields, "Công nghệ", a.get("technology_score"));

            if (!fields.isEmpty()) {
                out.append("\nHọc lực gần nhất:\n- ")
                        .append(String.join("\n- ", fields))
                        .append('\n');
            }
        } catch (Exception ignored) {
        }
    }

    private void appendInterests(StringBuilder out, UUID userId) {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList("""
                    SELECT interest_name,
                           level::text AS level
                    FROM hubt.candidate_interests
                    WHERE candidate_id = ?
                    ORDER BY created_at DESC
                    LIMIT 12
                    """, userId);

            if (!rows.isEmpty()) {
                List<String> values = rows.stream()
                        .map(x ->
                                x.get("interest_name") +
                                " (" + x.get("level") + ")"
                        )
                        .toList();

                out.append("\nSở thích đã khai báo: ")
                        .append(String.join(", ", values))
                        .append(".\n");
            }
        } catch (Exception ignored) {
        }
    }

    private void appendDisc(StringBuilder out, UUID userId) {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList("""
                    SELECT ds.d_score,
                           ds.i_score,
                           ds.s_score,
                           ds.c_score,
                           ds.primary_type,
                           ds.secondary_type,
                           ds.interpretation
                    FROM hubt.disc_scores ds
                    JOIN hubt.test_attempts ta
                      ON ta.id = ds.attempt_id
                    WHERE ta.user_id = ?
                    ORDER BY ta.submitted_at DESC NULLS LAST
                    LIMIT 1
                    """, userId);

            if (!rows.isEmpty()) {
                Map<String, Object> d = rows.get(0);

                out.append("\nKết quả DISC gần nhất: ")
                        .append("D=").append(d.get("d_score"))
                        .append(", I=").append(d.get("i_score"))
                        .append(", S=").append(d.get("s_score"))
                        .append(", C=").append(d.get("c_score"))
                        .append(", nhóm chính=").append(d.get("primary_type"))
                        .append(". ");

                if (d.get("interpretation") != null) {
                    out.append(d.get("interpretation"));
                }

                out.append('\n');
            }
        } catch (Exception ignored) {
        }
    }

    private void appendRecommendations(StringBuilder out, UUID userId) {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList("""
                    SELECT mr.rank_position,
                           m.code,
                           m.name,
                           mr.total_score,
                           mr.disc_score,
                           mr.academic_score,
                           mr.interest_score,
                           mr.admission_compatibility_score,
                           mr.explanation
                    FROM hubt.recommendation_runs rr
                    JOIN hubt.major_recommendations mr
                      ON mr.recommendation_run_id = rr.id
                    JOIN hubt.majors m
                      ON m.id = mr.major_id
                    WHERE rr.candidate_id = ?
                      AND rr.id = (
                          SELECT id
                          FROM hubt.recommendation_runs
                          WHERE candidate_id = ?
                          ORDER BY generated_at DESC
                          LIMIT 1
                      )
                    ORDER BY mr.rank_position
                    LIMIT 5
                    """, userId, userId);

            if (!rows.isEmpty()) {
                out.append("\nGợi ý ngành gần nhất của hệ thống:\n");

                for (Map<String, Object> row : rows) {
                    out.append("- #")
                            .append(row.get("rank_position"))
                            .append(" ")
                            .append(row.get("name"))
                            .append(" (")
                            .append(row.get("code"))
                            .append("), phù hợp ")
                            .append(row.get("total_score"))
                            .append("%");

                    if (row.get("explanation") != null) {
                        out.append(" - ")
                                .append(row.get("explanation"));
                    }

                    out.append('\n');
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void add(List<String> fields, String label, Object value) {
        if (value == null) {
            return;
        }

        String text = String.valueOf(value).trim();

        if (!text.isBlank() && !"null".equalsIgnoreCase(text)) {
            fields.add(label + ": " + text);
        }
    }
}
