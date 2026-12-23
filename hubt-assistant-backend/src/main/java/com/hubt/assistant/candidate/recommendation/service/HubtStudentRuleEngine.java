package com.hubt.assistant.candidate.recommendation.service;

import com.hubt.assistant.candidate.portal.controller.CandidatePortalProfileController;
import com.hubt.assistant.publiccatalog.service.OfficialHubtCatalog;
import com.hubt.assistant.publiccatalog.service.OfficialHubtCatalog.Entry;

import java.text.Normalizer;
import java.util.*;

/**
 * HUBT-5P Personalized Major Selection Framework.
 * Translates general national/VNU suitability dimensions (academic readiness, behavioral fit,
 * curriculum satisfaction) into HUBT student-specific admission & practical rules across 26 majors:
 *  1) Subject-major academic capability
 *  2) Real HUBT combination score vs K31 2026 cutoff + MOET priority bonus
 *  3) DISC behavioral alignment with HUBT's practice-oriented training
 *  4) Declared interests + career goal signals
 *  5) Practical HUBT fit (tuition budget tier vs K31 tuition + training orientation)
 */
public final class HubtStudentRuleEngine {

    private HubtStudentRuleEngine() {}

    public record StudentProfileContext(
            String priorityArea,
            String priorityObject,
            String preferredMethod,
            String preferredCombination,
            String tuitionBudgetTier,
            String academicConductRank,
            String hubtOrientation,
            String careerGoal
    ) {
        public static StudentProfileContext defaults() {
            return new StudentProfileContext("KV3", "NONE", "100", "AUTO", "8M_TO_12M", "KHA", "UNDECIDED", null);
        }
    }

    public record ComboEvaluation(
            String bestCombination,
            double rawScore,
            double priorityBonus,
            double totalScore,
            double cutoffReference,
            double margin,
            String methodLabel,
            String admissionStatus,
            String admissionLabel,
            double compatibilityScore,
            boolean estimatedCulturalOnly
    ) {}

    public record PracticalEvaluation(
            double practicalScore,
            String tuitionFitLabel,
            boolean orientationMatched,
            String budgetWarning
    ) {}

    public record MajorEvaluation(
            Entry entry,
            double academicScore,
            double discScore,
            Double interestScore,
            ComboEvaluation combo,
            PracticalEvaluation practical,
            double totalScore,
            String explanation,
            String hubtStudentInsight
    ) {}

    /**
     * Computes all directly calculable 3-subject HUBT combinations from 5 marks:
     * marks = [math, literature, english, physics, chemistry].
     */
    public static Map<String, Double> computeCombinationScores(double[] marks) {
        Map<String, Double> out = new LinkedHashMap<>();
        if (marks == null || marks.length < 5) return out;
        double math = marks[0], lit = marks[1], eng = marks[2], phys = marks[3], chem = marks[4];
        out.put("A00", round2(math + phys + chem));
        out.put("A01", round2(math + phys + eng));
        out.put("D01", round2(math + lit + eng));
        out.put("D07", round2(math + chem + eng));
        out.put("C01", round2(lit + math + phys));
        out.put("C02", round2(lit + math + chem));
        return out;
    }

    /**
     * Current MOET priority formula: full bonus when total < 22.5, linearly tapered above 22.5.
     */
    public static double effectivePriorityBonus(double rawThreeSubjectScore, String priorityArea, String priorityObject) {
        double rawBonus = CandidatePortalProfileController.computePriorityBonus(priorityArea, priorityObject);
        if (rawBonus <= 0) return 0.0;
        if (rawThreeSubjectScore < 22.5) return round2(rawBonus);
        double scaled = Math.max(0.0, ((30.0 - rawThreeSubjectScore) / 7.5) * rawBonus);
        return round2(scaled);
    }

    public static ComboEvaluation evaluateAdmissionFit(Entry entry, double[] marks, StudentProfileContext ctx) {
        StudentProfileContext safeCtx = ctx == null ? StudentProfileContext.defaults() : ctx;
        Map<String, Double> allCombos = computeCombinationScores(marks);

        String bestCombo = null;
        double bestRaw = -1.0;
        boolean estimatedOnly = false;

        // 1. Honor preferred combination if major accepts it and it's calculable
        String pref = safeCtx.preferredCombination();
        if (pref != null && !"AUTO".equalsIgnoreCase(pref)
                && entry.combinations().contains(pref.toUpperCase(Locale.ROOT))
                && allCombos.containsKey(pref.toUpperCase(Locale.ROOT))) {
            bestCombo = pref.toUpperCase(Locale.ROOT);
            bestRaw = allCombos.get(bestCombo);
        } else {
            // 2. Otherwise pick the highest-scoring combination accepted by this HUBT major
            for (String code : entry.combinations()) {
                Double score = allCombos.get(code);
                if (score != null && score > bestRaw) {
                    bestRaw = score;
                    bestCombo = code;
                }
            }
        }

        // 3. Fallback for talent/specialized combos (Architecture V00/H00, Design H01)
        if (bestCombo == null) {
            estimatedOnly = true;
            if (entry.isTalentRequired()) {
                bestCombo = entry.combinations().isEmpty() ? "H01" : entry.combinations().get(0);
                // Estimate scale-30 from cultural core (Toán + Văn + trung bình 2 môn)
                bestRaw = round2(marks[0] + marks[1] + (marks[0] + marks[1]) / 2.0);
            } else {
                bestCombo = "D01";
                bestRaw = allCombos.getOrDefault("D01", round2(marks[0] + marks[1] + marks[2]));
            }
        }

        double bonus = effectivePriorityBonus(bestRaw, safeCtx.priorityArea(), safeCtx.priorityObject());
        double total = round2(Math.min(30.0, bestRaw + bonus));

        boolean transcriptMethod = "200".equals(safeCtx.preferredMethod()) || "406".equals(safeCtx.preferredMethod());
        double cutoff = transcriptMethod ? entry.cutoffTranscript() : entry.cutoffExam();
        String methodLabel = transcriptMethod ? "Học bạ THPT (200)" : "Điểm thi THPT (100)";
        double margin = round2(total - cutoff);

        double compatibility;
        String status;
        String label;
        if (margin >= 4.0) {
            compatibility = Math.min(100.0, 95.0 + Math.min(5.0, (margin - 4.0) * 1.0));
            status = "SAFE";
            label = "An toàn cao";
        } else if (margin >= 1.5) {
            compatibility = 84.0 + ((margin - 1.5) / 2.5) * 11.0;
            status = "SAFE";
            label = "An toàn";
        } else if (margin >= -0.5) {
            compatibility = 68.0 + ((margin + 0.5) / 2.0) * 16.0;
            status = "FEASIBLE";
            label = "Khả thi";
        } else if (margin >= -2.5) {
            compatibility = 45.0 + ((margin + 2.5) / 2.0) * 23.0;
            status = "STRETCH";
            label = "Cần phấn đấu";
        } else {
            compatibility = Math.max(18.0, 45.0 + (margin + 2.5) * 4.0);
            status = "STRETCH";
            label = "Thử thách cao";
        }

        // Check MOET academic conduct rank threshold for Health majors
        if (entry.isHealthGroup() && "GIOI".equals(entry.minAcademicRank())
                && !"GIOI".equalsIgnoreCase(safeCtx.academicConductRank())) {
            compatibility = Math.max(25.0, compatibility - 12.0);
            if ("SAFE".equals(status)) {
                status = "FEASIBLE";
                label = "Cần đủ học lực Giỏi";
            }
        }

        return new ComboEvaluation(
                bestCombo, bestRaw, bonus, total, cutoff, margin,
                methodLabel, status, label, round2(MatchingMath.clamp(compatibility)), estimatedOnly
        );
    }

    public static PracticalEvaluation evaluatePracticalFit(Entry entry, StudentProfileContext ctx) {
        StudentProfileContext safeCtx = ctx == null ? StudentProfileContext.defaults() : ctx;
        int fee = entry.firstSemesterFee();
        String tier = safeCtx.tuitionBudgetTier() == null ? "8M_TO_12M" : safeCtx.tuitionBudgetTier().toUpperCase(Locale.ROOT);

        double score;
        String fitLabel;
        String warning = null;

        switch (tier) {
            case "UNDER_8M" -> {
                if (fee <= 8_000_000) {
                    score = 96.0;
                    fitLabel = "Phù hợp ngân sách (≤ 8 triệu/kỳ)";
                } else if (fee <= 10_500_000) {
                    score = 76.0;
                    fitLabel = "Nhỉnh hơn ngân sách ~2 triệu/kỳ";
                    warning = "Học phí kỳ I (~" + formatMillions(fee) + " triệu) cao hơn mức dự kiến ≤ 8 triệu/kỳ.";
                } else if (fee <= 17_000_000) {
                    score = 48.0;
                    fitLabel = "Vượt ngân sách dự kiến";
                    warning = "Học phí kỳ I (~" + formatMillions(fee) + " triệu) cao hơn đáng kể so với ngân sách ≤ 8 triệu/kỳ.";
                } else {
                    score = 22.0;
                    fitLabel = "Vượt xa ngân sách dự kiến";
                    warning = "Ngành khối Sức khỏe có học phí kỳ I (~" + formatMillions(fee) + " triệu), cần cân nhắc kế hoạch tài chính.";
                }
            }
            case "8M_TO_12M" -> {
                if (fee <= 12_000_000) {
                    score = 95.0;
                    fitLabel = "Phù hợp ngân sách (8–12 triệu/kỳ)";
                } else if (fee <= 17_000_000) {
                    score = 70.0;
                    fitLabel = "Cao hơn ngân sách ~4 triệu/kỳ";
                    warning = "Học phí kỳ I (~" + formatMillions(fee) + " triệu) cao hơn khung 8–12 triệu/kỳ.";
                } else {
                    score = 35.0;
                    fitLabel = "Vượt xa ngân sách dự kiến";
                    warning = "Học phí kỳ I (~" + formatMillions(fee) + " triệu) vượt khung ngân sách 8–12 triệu/kỳ.";
                }
            }
            case "12M_TO_20M" -> {
                if (fee <= 20_000_000) {
                    score = 95.0;
                    fitLabel = "Phù hợp ngân sách (12–20 triệu/kỳ)";
                } else {
                    score = 52.0;
                    fitLabel = "Vượt khung 20 triệu/kỳ";
                    warning = "Học phí kỳ I (~" + formatMillions(fee) + " triệu) vượt khung 12–20 triệu/kỳ.";
                }
            }
            default -> {
                score = 92.0;
                fitLabel = "Ngân sách linh hoạt";
            }
        }

        boolean orientationMatched = matchesOrientation(entry, safeCtx.hubtOrientation());
        if (orientationMatched) {
            score = Math.min(100.0, score + 8.0);
        }

        return new PracticalEvaluation(round2(score), fitLabel, orientationMatched, warning);
    }

    public static Map<String, Integer> mergeCareerGoalSignals(Map<String, Integer> declaredInterests, String careerGoal) {
        Map<String, Integer> merged = new TreeMap<>(declaredInterests == null ? Map.of() : declaredInterests);
        if (careerGoal == null || careerGoal.isBlank()) return merged;
        String text = norm(careerGoal);
        addSignal(merged, text, "TECHNOLOGY", "cong nghe", "lap trinh", "phan mem", "cntt", "it", "ky thuat", "o to", "dien tu", "co dien", "xay dung", "ai", "tri tue nhan tao");
        addSignal(merged, text, "DATA", "du lieu", "phan tich", "tai chinh", "ke toan", "ngan hang", "kiem toan", "data");
        addSignal(merged, text, "BUSINESS", "kinh doanh", "quan tri", "marketing", "khoi nghiep", "thuong mai", "xuat nhap khau", "logistics", "kinh te");
        addSignal(merged, text, "HEALTH", "bac si", "y khoa", "duoc", "dieu duong", "y te", "suc khoe", "nha khoa", "rang ham mat", "benh vien");
        addSignal(merged, text, "LANGUAGE", "tieng anh", "tieng trung", "tieng nga", "ngon ngu", "phien dich", "bien dich", "du lich", "lu hanh", "khach san");
        addSignal(merged, text, "COMMUNICATION", "giao tiep", "truyen thong", "du lich", "khach hang", "ngoai giao", "su kien");
        addSignal(merged, text, "LAW", "luat", "phap che", "phap ly", "toa an", "hanh chinh", "nha nuoc", "chinh sach");
        addSignal(merged, text, "ARTS", "thiet ke", "do hoa", "kien truc", "noi that", "my thuat", "sang tao", "ve");
        addSignal(merged, text, "ENVIRONMENT", "moi truong", "tai nguyen", "do thi", "sinh thai");
        return merged;
    }

    private static void addSignal(Map<String, Integer> target, String text, String code, String... keywords) {
        for (String kw : keywords) {
            if (text.contains(kw)) {
                target.merge(code, 75, Math::max);
                return;
            }
        }
    }

    public static double combineHubt5P(
            double academicScore,
            double admissionScore,
            double discScore,
            Double interestScore,
            double practicalScore
    ) {
        double raw = interestScore != null
                ? 0.30 * academicScore + 0.25 * admissionScore + 0.20 * discScore + 0.15 * interestScore + 0.10 * practicalScore
                : 0.35 * academicScore + 0.28 * admissionScore + 0.25 * discScore + 0.12 * practicalScore;
        return round2(MatchingMath.clamp(raw));
    }

    public static double combineMlWithHubtGuardrails(double mlScore, double admissionScore, double practicalScore) {
        return round2(MatchingMath.clamp(0.75 * mlScore + 0.15 * admissionScore + 0.10 * practicalScore));
    }

    public static double evaluateInterestAndGoal(Entry entry, Map<String, Integer> declaredInterests, String careerGoal) {
        Map<String, Integer> merged = mergeCareerGoalSignals(declaredInterests, careerGoal);
        double base = merged.isEmpty() ? 0.0 : ReferenceMatching.interest(entry, merged);
        double bonus = directCareerGoalAffinity(entry, careerGoal);
        if (merged.isEmpty() && bonus <= 0) return -1.0;
        boolean hasGoal = careerGoal != null && !careerGoal.isBlank();
        double adjustedBase = hasGoal ? base * 0.85 : base;
        return round2(MatchingMath.clamp(adjustedBase + bonus));
    }

    public static double directCareerGoalAffinity(Entry entry, String careerGoal) {
        if (entry == null || careerGoal == null || careerGoal.isBlank()) return 0.0;
        String goal = norm(careerGoal);
        String target = norm(entry.name() + " " + entry.overview() + " " + entry.careers());
        if (goal.contains(norm(entry.name()))) return 18.0;

        Map<String, List<String>> majorKeywords = Map.ofEntries(
                Map.entry("7480201", List.of("lap trinh", "phan mem", "cntt", "cong nghe thong tin", "tri tue nhan tao", "ai", "developer", "data", "he thong thong tin")),
                Map.entry("7510203", List.of("co dien tu", "tu dong hoa", "robot", "co khi")),
                Map.entry("7510205", List.of("o to", "oto", "xe hoi")),
                Map.entry("7510301", List.of("dien tu", "mach dien", "ky thuat dien")),
                Map.entry("7580201", List.of("xay dung", "thi cong", "ket cau")),
                Map.entry("7580101", List.of("kien truc", "ban ve")),
                Map.entry("7210403", List.of("do hoa", "graphic", "thuong hieu", "thi giac")),
                Map.entry("7580108", List.of("noi that", "khong gian")),
                Map.entry("7340101", List.of("quan tri kinh doanh", "qtkd", "khoi nghiep", "marketing")),
                Map.entry("7340120", List.of("kinh doanh quoc te", "xuat nhap khau", "logistics")),
                Map.entry("7340201", List.of("tai chinh", "ngan hang", "tin dung", "dau tu")),
                Map.entry("7340301", List.of("ke toan", "kiem toan")),
                Map.entry("7380107", List.of("luat", "phap che", "phap ly")),
                Map.entry("7720101", List.of("y khoa", "bac si")),
                Map.entry("7720201", List.of("duoc", "duoc si", "thuoc")),
                Map.entry("7720301", List.of("dieu duong", "y ta", "cham soc benh nhan")),
                Map.entry("7720501", List.of("rang ham mat", "nha khoa", "nha si")),
                Map.entry("7220201", List.of("tieng anh", "ngon ngu anh", "ielts")),
                Map.entry("7220202", List.of("tieng nga", "ngon ngu nga")),
                Map.entry("7220204", List.of("tieng trung", "trung quoc", "hsk")),
                Map.entry("7810103", List.of("du lich", "lu hanh", "tour", "khach san"))
        );

        for (String kw : majorKeywords.getOrDefault(entry.code(), List.of())) {
            if (goal.contains(kw)) return 15.0;
        }
        long tokenHits = Arrays.stream(goal.split("\\s+"))
                .filter(t -> t.length() >= 4 && target.contains(t))
                .distinct()
                .count();
        return tokenHits >= 2 ? 8.0 : 0.0;
    }

    public static List<MajorEvaluation> simulateAllHubtMajors(
            double[] marks,
            double[] disc,
            Map<String, Integer> interests,
            StudentProfileContext ctx
    ) {
        double[] x = MatchingMath.normalize(marks, disc);
        String goal = ctx == null ? null : ctx.careerGoal();
        Map<String, Integer> effectiveInterests = mergeCareerGoalSignals(interests, goal);
        List<MajorEvaluation> out = new ArrayList<>();
        for (Entry entry : OfficialHubtCatalog.entries()) {
            double[] aw = ReferenceMatching.academic(entry);
            double[] dw = ReferenceMatching.disc(entry);
            double academic = round2(MatchingMath.academicScore(x, aw));
            double discScore = round2(MatchingMath.discScore(x, dw));
            double evalInterest = evaluateInterestAndGoal(entry, interests, goal);
            Double interestScore = evalInterest < 0 ? null : evalInterest;
            ComboEvaluation combo = evaluateAdmissionFit(entry, marks, ctx);
            PracticalEvaluation practical = evaluatePracticalFit(entry, ctx);
            double total = combineHubt5P(academic, combo.compatibilityScore(), discScore, interestScore, practical.practicalScore());

            String explanation = buildExplanation(entry, x, aw, effectiveInterests, combo, practical, true);
            String insight = buildStudentInsight(entry, combo, practical);
            out.add(new MajorEvaluation(entry, academic, discScore, interestScore, combo, practical, total, explanation, insight));
        }
        out.sort(Comparator.comparingDouble(MajorEvaluation::totalScore).reversed()
                .thenComparing(e -> e.entry().code()));
        return out;
    }

    public static String buildExplanation(
            Entry entry,
            double[] x,
            double[] academicWeights,
            Map<String, Integer> effectiveInterests,
            ComboEvaluation combo,
            PracticalEvaluation practical,
            boolean usingReferenceWeights
    ) {
        StringBuilder sb = new StringBuilder();
        sb.append("Thế mạnh môn học: ").append(ReferenceMatching.strongest(x, academicWeights)).append(". ");
        sb.append("Tổ hợp ").append(combo.bestCombination()).append(" đạt ")
                .append(fmt(combo.totalScore())).append("đ");
        if (combo.priorityBonus() > 0) {
            sb.append(" (gồm +").append(fmt(combo.priorityBonus())).append("đ ưu tiên)");
        }
        sb.append(" so với chuẩn K31 ").append(fmt(combo.cutoffReference())).append("đ (")
                .append(combo.admissionLabel()).append("). ");

        if (!effectiveInterests.isEmpty()) {
            List<String> matched = entry.interests().stream()
                    .filter(effectiveInterests::containsKey)
                    .sorted()
                    .map(ReferenceMatching.INTEREST_NAMES::get)
                    .toList();
            if (!matched.isEmpty()) {
                sb.append("Khớp định hướng: ").append(String.join(", ", matched)).append(". ");
            }
        }
        if (practical.budgetWarning() != null) {
            sb.append(practical.budgetWarning()).append(" ");
        }
        if (entry.isHealthGroup()) {
            sb.append("Lưu ý điều kiện ngưỡng học lực khối Sức khỏe và môn Sinh học (nếu xét B00). ");
        }
        if (entry.isTalentRequired()) {
            sb.append("Ngành yêu cầu bổ sung điểm thi năng khiếu Vẽ mỹ thuật. ");
        }
        if (!usingReferenceWeights) {
            sb.append("Dùng trọng số cấu hình quản trị viên HUBT.");
        }
        return sb.toString().trim();
    }

    public static String buildStudentInsight(Entry entry, ComboEvaluation combo, PracticalEvaluation practical) {
        String action = switch (combo.admissionStatus()) {
            case "SAFE" -> "Mức điểm tổ hợp " + combo.bestCombination() + " tạo biên an toàn tốt cho nguyện vọng ưu tiên.";
            case "FEASIBLE" -> "Mức điểm tổ hợp " + combo.bestCombination() + " trong vùng cạnh tranh; nên đặt cùng 1–2 ngành dự phòng.";
            default -> "Điểm hiện tại còn thấp hơn chuẩn K31 (" + fmt(combo.cutoffReference()) + "đ); nên cân nhắc phương thức học bạ hoặc ngành tương cận.";
        };
        return action + " " + practical.tuitionFitLabel() + ".";
    }

    /**
     * Structured metadata explaining the HUBT-5P personalized student framework for the Research & Recommendations UI.
     */
    public static Map<String, Object> frameworkSummary() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("code", "HUBT_5P_V5");
        out.put("name", "Bộ quy tắc chọn ngành cá nhân hóa HUBT-5P");
        out.put("subtitle", "Chuyển hóa từ mô hình nghiên cứu tổng quát (Toàn quốc / ĐHQGHN / UCI) sang đặc thù sinh viên HUBT");
        out.put("pillars", List.of(
                Map.of("key", "academic", "name", "1. Học lực chuyên ngành", "weight", 30,
                        "detail", "Đánh giá năng lực 5 môn cốt lõi theo trọng số chương trình đào tạo thực hành tại HUBT."),
                Map.of("key", "admission", "name", "2. Tổ hợp & Khả năng trúng tuyển K31", "weight", 25,
                        "detail", "Tự tính tổ hợp mạnh nhất (A00, A01, D01, D07, C01, C02) + điểm ưu tiên Bộ GD&ĐT đối chiếu điểm chuẩn 2026 từng ngành HUBT."),
                Map.of("key", "disc", "name", "3. Hành vi nghề nghiệp DISC", "weight", 20,
                        "detail", "Đo độ khớp phong cách làm việc D–I–S–C với môi trường đào tạo định hướng ứng dụng của HUBT."),
                Map.of("key", "interest", "name", "4. Sở thích & Mục tiêu nghề nghiệp", "weight", 15,
                        "detail", "Kết hợp lĩnh vực quan tâm đã chọn và phân tích mục tiêu nghề nghiệp trong hồ sơ cá nhân."),
                Map.of("key", "practical", "name", "5. Tài chính & Điều kiện thực tế HUBT", "weight", 10,
                        "detail", "Đối chiếu 4 phân khúc học phí HUBT (7,3tr – 9,9tr – 15,8tr – 49,9tr/kỳ), học lực khối Sức khỏe và yêu cầu năng khiếu.")
        ));
        out.put("comparison", List.of(
                Map.of("aspect", "Đối tượng & định hướng đào tạo",
                        "national", "Nghiên cứu chung toàn quốc / ĐHQG thiên về khảo sát học thuật, GPA sau nhập học.",
                        "hubt", "Sinh viên HUBT chọn đại học định hướng ứng dụng, chú trọng khả năng ra trường làm nghề sớm."),
                Map.of("aspect", "Ngưỡng đầu vào & tổ hợp",
                        "national", "Thường đánh giá điểm trung bình chung mà bỏ qua cấu trúc tổ hợp 3 môn cụ thể.",
                        "hubt", "26 ngành HUBT chia ngưỡng rõ: 15–15,5đ (đa số), 18đ (Điều dưỡng), 20đ (Luật KT, Dược), 22đ (Y khoa, RHM)."),
                Map.of("aspect", "Yếu tố tài chính gia đình",
                        "national", "Ít đưa học phí vào thuật toán xếp hạng ngành học.",
                        "hubt", "Học phí HUBT trải rộng 7,3 – 49,9 triệu/kỳ; bắt buộc đối chiếu ngân sách để phụ huynh & thí sinh chọn khả thi."),
                Map.of("aspect", "Ràng buộc ngành đặc thù",
                        "national", "Xếp hạng đồng nhất giữa các ngành.",
                        "hubt", "Gắn cảnh báo riêng cho khối Sức khỏe (học lực Giỏi/Khá) và Kiến trúc – Thiết kế (thi năng khiếu Vẽ).")
        ));
        out.put("majorCount", OfficialHubtCatalog.entries().size());
        return out;
    }

    private static boolean matchesOrientation(Entry entry, String orientation) {
        if (orientation == null || "UNDECIDED".equalsIgnoreCase(orientation)) return false;
        return switch (orientation.toUpperCase(Locale.ROOT)) {
            case "PRACTICAL_BUSINESS" -> "Kinh tế & kinh doanh".equals(entry.group());
            case "TECH_ENGINEERING" -> "Công nghệ & kỹ thuật".equals(entry.group());
            case "HEALTH_CARE" -> "Sức khỏe".equals(entry.group());
            case "LANGUAGE_TOURISM" -> "Ngôn ngữ & du lịch".equals(entry.group());
            case "LAW_PUBLIC" -> "Luật & quản lý công".equals(entry.group());
            case "CREATIVE_DESIGN" -> "Sáng tạo & thiết kế".equals(entry.group());
            default -> false;
        };
    }

    private static String norm(String input) {
        return Normalizer.normalize(input == null ? "" : input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replace('đ', 'd');
    }

    private static String formatMillions(int vnd) {
        return String.format(Locale.US, "%.1f", vnd / 1_000_000.0);
    }

    private static String fmt(double v) {
        return String.format(Locale.US, "%.2f", v).replaceAll("\\.?0+$", "");
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
