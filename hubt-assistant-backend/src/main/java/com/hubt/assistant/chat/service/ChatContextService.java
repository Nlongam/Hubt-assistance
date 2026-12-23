package com.hubt.assistant.chat.service;

import com.hubt.assistant.candidate.recommendation.service.CandidateRecommendationService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ChatContextService {

    private final JdbcTemplate jdbc;
    private final CandidateRecommendationService recommendationService;

    public ChatContextService(JdbcTemplate jdbc, CandidateRecommendationService recommendationService) {
        this.jdbc = jdbc;
        this.recommendationService = recommendationService;
    }

    /**
     * Privacy-safe personalized context for AI: NEVER includes PII (full name, email, phone, CCCD, address).
     * Synchronizes role (CANDIDATE/PARENT), academic scores + best HUBT combinations, DISC result,
     * declared interests, HUBT admission preferences, and live Top-5 HUBT-5P / ML recommendations.
     */
    @SuppressWarnings("unchecked")
    public String build(UUID userId) {
        StringBuilder out = new StringBuilder();
        boolean isParent = isParentAccount(userId);
        Map<String, Object> snap = recommendationService.liveSnapshotForChat(userId);

        out.append("""
                Vai trò hệ thống: HUBT Assistant - trợ lý tư vấn tuyển sinh và định hướng ngành của Trường Đại học Kinh doanh và Công nghệ Hà Nội (HUBT).
                Nguyên tắc trả lời ngắn gọn, trúng trọng tâm:
                - Người dùng đã được đồng bộ sẵn hồ sơ học tập, DISC và kết quả xếp hạng HUBT-5P/ML ẩn danh bên dưới -> KHÔNG hỏi lại những dữ liệu đã có; đi thẳng vào phân tích, so sánh và khuyến nghị cụ thể.
                - Chỉ dùng dữ liệu tuyển sinh HUBT K31 2026 làm nguồn số liệu cho điểm chuẩn, học phí, tổ hợp, chỉ tiêu; không tự bịa số liệu.
                - Điểm phù hợp 0–100 là định hướng hỗ trợ quyết định, không phải cam kết trúng tuyển.
                """);

        out.append("\nĐối tượng đang trò chuyện: ")
                .append(isParent ? "Phụ huynh (đang tìm hiểu chọn ngành, học phí và lộ trình cho con tại HUBT).\n"
                        : "Thí sinh / Học sinh THPT (đang tìm hiểu chọn ngành và xét tuyển tại HUBT).\n");

        Map<String, Object> pCtx = (Map<String, Object>) snap.getOrDefault("profileContext", Map.of());
        appendProfilePreferences(out, userId, pCtx);
        appendAcademicAndCombos(out, snap);
        appendDisc(out, (Map<String, Object>) snap.getOrDefault("disc", Map.of()));
        appendInterests(out, (List<String>) snap.getOrDefault("interestLabels", List.of()));
        appendLiveRecommendations(out, snap);

        return out.toString().trim();
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> statusSummary(UUID userId) {
        boolean isParent = isParentAccount(userId);
        Map<String, Object> snap = recommendationService.liveSnapshotForChat(userId);
        Map<String, Object> disc = (Map<String, Object>) snap.getOrDefault("disc", Map.of());
        List<String> interests = (List<String>) snap.getOrDefault("interestLabels", List.of());
        Map<String, Object> pCtx = (Map<String, Object>) snap.getOrDefault("profileContext", Map.of());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("accountRole", isParent ? "PARENT" : "CANDIDATE");
        out.put("hasAcademic", Boolean.TRUE.equals(snap.get("hasAcademic")));
        out.put("hasDisc", Boolean.TRUE.equals(snap.get("hasDisc")));
        out.put("hasInterests", !interests.isEmpty());
        out.put("hasRecommendations", Boolean.TRUE.equals(snap.get("hasRecommendations")));
        out.put("discCode", disc.get("profileCode") != null ? disc.get("profileCode") : disc.get("primaryType"));
        out.put("bestCombination", snap.get("bestCombination"));
        out.put("bestCombinationScore", snap.get("bestCombinationScore"));
        out.put("topMajorName", snap.get("topMajorName"));
        out.put("topMajorScore", snap.get("topMajorScore"));
        out.put("modelStatus", snap.get("modelStatus"));
        out.put("modelName", snap.get("modelName"));
        out.put("tuitionBudgetTier", pCtx.get("tuitionBudgetTier"));
        out.put("preferredAdmissionMethod", pCtx.get("preferredAdmissionMethod"));
        out.put("privacyNote", "Chỉ đồng bộ điểm, DISC, sở thích và kết quả gợi ý ẩn danh (không gửi họ tên, SĐT, email, CCCD).");
        return out;
    }

    private boolean isParentAccount(UUID userId) {
        try {
            List<String> roles = jdbc.queryForList("""
                    SELECT r.code FROM hubt.user_roles ur
                    JOIN hubt.roles r ON r.id = ur.role_id
                    WHERE ur.user_id = ? AND ur.active = TRUE AND r.active = TRUE
                    """, String.class, userId);
            return roles.contains("PARENT") && !roles.contains("CANDIDATE");
        } catch (Exception ignored) {
            return false;
        }
    }

    private void appendProfilePreferences(StringBuilder out, UUID userId, Map<String, Object> pCtx) {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList("""
                    SELECT graduation_year, education_level, career_goal, preferred_study_location
                    FROM hubt.candidate_profiles WHERE user_id = ? LIMIT 1
                    """, userId);

            List<String> fields = new ArrayList<>();
            if (!rows.isEmpty()) {
                Map<String, Object> p = rows.get(0);
                add(fields, "Năm tốt nghiệp", p.get("graduation_year"));
                add(fields, "Hệ học", p.get("education_level"));
                add(fields, "Mục tiêu nghề nghiệp", p.get("career_goal"));
                add(fields, "Khu vực học", p.get("preferred_study_location"));
            }
            add(fields, "Phương thức ưu tiên", methodLabel(pCtx.get("preferredAdmissionMethod")));
            add(fields, "Khu vực / Đối tượng ưu tiên", pCtx.get("priorityArea") + " / " + pCtx.get("priorityObject"));
            add(fields, "Ngân sách học phí kỳ vọng", budgetLabel(pCtx.get("tuitionBudgetTier")));
            add(fields, "Học lực lớp 12", pCtx.get("academicConductRank"));
            add(fields, "Định hướng HUBT", pCtx.get("hubtOrientation"));

            if (!fields.isEmpty()) {
                out.append("\nHồ sơ định hướng tuyển sinh HUBT (ẩn danh):\n- ")
                        .append(String.join("\n- ", fields))
                        .append('\n');
            }
        } catch (Exception ignored) {
        }
    }

    @SuppressWarnings("unchecked")
    private void appendAcademicAndCombos(StringBuilder out, Map<String, Object> snap) {
        Map<String, Object> a = (Map<String, Object>) snap.getOrDefault("academic", Map.of());
        if (a.isEmpty()) {
            out.append("\nHọc lực THPT: Chưa nhập đủ 5 môn.\n");
            return;
        }
        List<String> fields = new ArrayList<>();
        add(fields, "Toán", a.get("math_score"));
        add(fields, "Ngữ văn", a.get("literature_score"));
        add(fields, "Tiếng Anh", a.get("foreign_language_score"));
        add(fields, "Vật lý", a.get("physics_score"));
        add(fields, "Hóa học", a.get("chemistry_score"));
        add(fields, "ĐTB chung", a.get("average_score"));
        out.append("\nHọc lực THPT: ").append(String.join(", ", fields)).append(".\n");

        Map<String, Double> combos = (Map<String, Double>) snap.get("combinationScores");
        if (combos != null && !combos.isEmpty()) {
            List<String> topCombos = combos.entrySet().stream()
                    .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
                    .limit(4)
                    .map(e -> e.getKey() + "=" + e.getValue() + "đ")
                    .toList();
            out.append("Tổ hợp xét tuyển HUBT mạnh nhất (chưa cộng ưu tiên): ")
                    .append(String.join(", ", topCombos)).append(".\n");
        }
    }

    private void appendDisc(StringBuilder out, Map<String, Object> d) {
        if (!Boolean.TRUE.equals(d.get("found"))) {
            out.append("\nTrắc nghiệm DISC: Chưa hoàn thành.\n");
            return;
        }
        out.append("\nKết quả DISC gần nhất: ")
                .append("D=").append(d.get("dScore")).append("%")
                .append(", I=").append(d.get("iScore")).append("%")
                .append(", S=").append(d.get("sScore")).append("%")
                .append(", C=").append(d.get("cScore")).append("%")
                .append(", mã nhóm=").append(d.get("profileCode") != null ? d.get("profileCode") : d.get("primaryType"))
                .append(". ");
        if (d.get("interpretation") != null) out.append(d.get("interpretation"));
        out.append('\n');
    }

    private void appendInterests(StringBuilder out, List<String> labels) {
        if (labels != null && !labels.isEmpty()) {
            out.append("\nSở thích đã lưu: ").append(String.join(", ", labels)).append(".\n");
        }
    }

    @SuppressWarnings("unchecked")
    private void appendLiveRecommendations(StringBuilder out, Map<String, Object> snap) {
        List<Map<String, Object>> top = (List<Map<String, Object>>) snap.getOrDefault("topRecommendations", List.of());
        if (top.isEmpty()) {
            out.append("\nXếp hạng gợi ý ngành HUBT-5P/ML: Chưa đủ cả học lực 5 môn và DISC để tính Top 5.\n");
            return;
        }
        out.append("\nTop 5 ngành gợi ý cá nhân hóa đồng bộ mới nhất (")
                .append(snap.get("modelName")).append("):\n");
        for (Map<String, Object> row : top) {
            out.append("- #").append(row.get("rank")).append(" ")
                    .append(row.get("majorName")).append(" (").append(row.get("majorCode")).append(")")
                    .append(" | Phù hợp: ").append(row.get("totalScore")).append("/100")
                    .append(" (Học lực ").append(row.get("academicScore"))
                    .append(", DISC ").append(row.get("discScore"))
                    .append(", Tổ hợp ").append(row.get("bestCombination")).append(" ")
                    .append(row.get("combinationScore")).append("đ vs chuẩn ").append(row.get("cutoffReference")).append("đ - ")
                    .append(row.get("admissionLabel")).append(")")
                    .append(" | Học phí kỳ I: ").append(formatMoney(row.get("firstSemesterFee")))
                    .append(" (").append(row.get("tuitionFitLabel")).append(")")
                    .append("\n");
        }
    }

    private String methodLabel(Object m) {
        return switch (String.valueOf(m)) {
            case "200" -> "200 - Xét học bạ THPT";
            case "402" -> "402 - Điểm ĐGNL (HSA/TSA)";
            case "405" -> "405 - Thi THPT kết hợp năng khiếu";
            case "406" -> "406 - Học bạ kết hợp năng khiếu";
            default -> "100 - Điểm thi tốt nghiệp THPT";
        };
    }

    private String budgetLabel(Object tier) {
        return switch (String.valueOf(tier)) {
            case "UNDER_8M" -> "Dưới 8 triệu/kỳ (Kinh tế, Luật, Ngôn ngữ, Thiết kế, Du lịch)";
            case "8M_TO_12M" -> "8 – 12 triệu/kỳ (bao gồm CNTT, Kỹ thuật, Xây dựng)";
            case "12M_TO_20M" -> "12 – 20 triệu/kỳ (bao gồm Dược học, Điều dưỡng)";
            default -> "Linh hoạt trên 20 triệu/kỳ (gồm Y khoa, Răng Hàm Mặt)";
        };
    }

    private String formatMoney(Object v) {
        if (v == null) return "chưa cập nhật";
        try {
            long n = Math.round(Double.parseDouble(String.valueOf(v)));
            return String.format(Locale.US, "%,d đ", n).replace(',', '.');
        } catch (Exception e) {
            return String.valueOf(v);
        }
    }

    private void add(List<String> fields, String label, Object value) {
        if (value == null) return;
        String text = String.valueOf(value).trim();
        if (!text.isBlank() && !"null".equalsIgnoreCase(text) && !"UNDECIDED".equalsIgnoreCase(text)) {
            fields.add(label + ": " + text);
        }
    }
}
