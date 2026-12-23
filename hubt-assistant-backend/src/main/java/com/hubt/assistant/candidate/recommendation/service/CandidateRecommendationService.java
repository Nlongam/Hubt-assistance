package com.hubt.assistant.candidate.recommendation.service;

import com.hubt.assistant.candidate.recommendation.service.HubtStudentRuleEngine.ComboEvaluation;
import com.hubt.assistant.candidate.recommendation.service.HubtStudentRuleEngine.MajorEvaluation;
import com.hubt.assistant.candidate.recommendation.service.HubtStudentRuleEngine.PracticalEvaluation;
import com.hubt.assistant.candidate.recommendation.service.HubtStudentRuleEngine.StudentProfileContext;
import com.hubt.assistant.publiccatalog.service.OfficialHubtCatalog;
import com.hubt.assistant.publiccatalog.service.OfficialHubtCatalog.Entry;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class CandidateRecommendationService {
    private final JdbcTemplate jdbc;
    private final PortableModelService model;

    public CandidateRecommendationService(JdbcTemplate jdbc, PortableModelService model) {
        this.jdbc = jdbc;
        this.model = model;
    }

    public Map<String, Object> latest(UUID uid) {
        Map<String, Object> disc = latestDisc(uid);
        Map<String, Object> academic = latestAcademic(uid);
        StudentProfileContext profileCtx = loadProfileContext(uid);
        Map<String, Integer> declaredInterests = interests(uid);
        Map<String, Integer> effectiveInterests = HubtStudentRuleEngine.mergeCareerGoalSignals(declaredInterests, profileCtx.careerGoal());
        boolean academicOk = academicReady(academic);

        List<Map<String, Object>> runs = jdbc.queryForList("""
                SELECT id, generated_at AS "generatedAt", disc_attempt_id AS "discAttemptId",
                       academic_profile_version AS "academicProfileVersion",
                       algorithm_type::text AS "algorithmType",
                       model_name AS "modelName", model_version AS "modelVersion"
                FROM hubt.recommendation_runs
                WHERE candidate_id = ?
                ORDER BY generated_at DESC, id DESC
                LIMIT 1
                """, uid);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("disc", disc);
        out.put("academicReady", academicOk);
        out.put("modelStatus", model.status());
        out.put("interestCount", declaredInterests.size());
        out.put("interestLabels", declaredInterests.keySet().stream().map(ReferenceMatching.INTEREST_NAMES::get).toList());
        out.put("profileContext", profileContextMap(profileCtx));
        out.put("hubtFramework", HubtStudentRuleEngine.frameworkSummary());
        if (academicOk) {
            out.put("combinationScores", HubtStudentRuleEngine.computeCombinationScores(marks(academic)));
        }

        if (runs.isEmpty()) {
            out.put("ready", false);
            out.put("recommendations", List.of());
            out.put("message", "Hãy nhập đủ năm điểm THPT, hoàn thành DISC và bấm Tính gợi ý.");
            return out;
        }

        Map<String, Object> run = runs.get(0);
        UUID runId = (UUID) run.get("id");
        List<Map<String, Object>> items = jdbc.queryForList("""
                SELECT mr.id, mr.major_id AS "majorId", m.code AS "majorCode", m.name AS "majorName",
                       f.name AS "facultyName", mr.rank_position AS "rankPosition",
                       mr.disc_score AS "discScore", mr.academic_score AS "academicScore",
                       mr.total_score AS "totalScore", mr.interest_score AS "interestScore",
                       mr.admission_compatibility_score AS "admissionCompatibilityScore",
                       mr.explanation, u.code AS "universityCode"
                FROM hubt.major_recommendations mr
                JOIN hubt.majors m ON m.id = mr.major_id
                LEFT JOIN hubt.faculties f ON f.id = m.faculty_id
                JOIN hubt.universities u ON u.id = m.university_id
                WHERE mr.recommendation_run_id = ?
                ORDER BY mr.rank_position
                """, runId);

        double[] rawMarks = academicOk ? marks(academic) : null;
        for (Map<String, Object> item : items) {
            if ("HUBT".equalsIgnoreCase(String.valueOf(item.get("universityCode")))) {
                OfficialHubtCatalog.enrich(item, "majorCode");
                Entry entry = OfficialHubtCatalog.find(String.valueOf(item.get("majorCode")));
                if (entry != null && rawMarks != null) {
                    ComboEvaluation combo = HubtStudentRuleEngine.evaluateAdmissionFit(entry, rawMarks, profileCtx);
                    PracticalEvaluation practical = HubtStudentRuleEngine.evaluatePracticalFit(entry, profileCtx);
                    attachHubtInsights(item, entry, combo, practical);
                }
            }
        }

        out.putAll(run);
        out.put("runId", runId);
        out.put("ready", !items.isEmpty());
        out.put("recommendations", items);
        out.put("stale",
                !Objects.equals(run.get("discAttemptId"), disc.get("attemptId"))
                        || !Objects.equals(run.get("academicProfileVersion"), academic.get("version"))
                        || ("WEIGHTED_SCORING".equals(run.get("algorithmType"))
                            && !Objects.equals(run.get("modelVersion"), version(effectiveInterests, profileCtx)))
        );
        return out;
    }

    @Transactional
    public Map<String, Object> generate(UUID uid) {
        Map<String, Object> disc = latestDisc(uid);
        Map<String, Object> academic = latestAcademic(uid);
        if (!Boolean.TRUE.equals(disc.get("found"))) {
            throw new IllegalStateException("Bạn cần hoàn thành bài DISC.");
        }
        if (!academicReady(academic)) {
            throw new IllegalStateException("Bạn cần lưu đủ điểm Toán, Văn, Anh, Lý và Hóa trong hồ sơ học tập.");
        }

        StudentProfileContext profileCtx = loadProfileContext(uid);
        double[] rawMarks = marks(academic);
        double[] rawDisc = new double[]{
                num(disc.get("dScore")), num(disc.get("iScore")),
                num(disc.get("sScore")), num(disc.get("cScore"))
        };
        double[] x = MatchingMath.normalize(rawMarks, rawDisc);

        List<Map<String, Object>> majors = jdbc.queryForList("""
                SELECT m.id, m.code, m.name, u.code AS "universityCode",
                       mdp.d_weight AS "dWeight", mdp.i_weight AS "iWeight",
                       mdp.s_weight AS "sWeight", mdp.c_weight AS "cWeight"
                FROM hubt.majors m
                JOIN hubt.universities u ON u.id = m.university_id
                LEFT JOIN LATERAL (
                    SELECT * FROM hubt.major_disc_profiles p
                    WHERE p.major_id = m.id
                      AND p.effective_from <= CURRENT_DATE
                      AND (p.effective_to IS NULL OR p.effective_to >= CURRENT_DATE)
                    ORDER BY p.version DESC LIMIT 1
                ) mdp ON TRUE
                WHERE m.deleted_at IS NULL
                  AND m.status::text = 'ACTIVE'
                  AND m.university_id = (SELECT university_id FROM hubt.users WHERE id = ?)
                """, uid);

        int activeCount = majors.size();
        // HUBT: only the verified 2026 catalog; do not rank stray test majors.
        majors = majors.stream()
                .filter(m -> !"HUBT".equalsIgnoreCase(String.valueOf(m.get("universityCode")))
                        || OfficialHubtCatalog.find(String.valueOf(m.get("code"))) != null)
                .toList();

        Map<String, Integer> declaredInterests = interests(uid);
        Map<String, Integer> effectiveInterests = HubtStudentRuleEngine.mergeCareerGoalSignals(declaredInterests, profileCtx.careerGoal());

        Map<UUID, double[]> weights = new HashMap<>();
        Set<UUID> invalid = new HashSet<>();
        for (Map<String, Object> row : jdbc.queryForList("""
                SELECT r.major_id AS "majorId", s.code, s.name, r.weight
                FROM hubt.major_academic_requirements r
                JOIN hubt.subjects s ON s.id = r.subject_id
                """)) {
            UUID id = (UUID) row.get("majorId");
            int index = MatchingMath.subjectIndex(String.valueOf(row.get("code")), String.valueOf(row.get("name")));
            double w = num(row.get("weight"));
            if (index < 0) {
                if (w > 0) invalid.add(id);
                continue;
            }
            double[] ws = weights.computeIfAbsent(id, k -> new double[5]);
            if (ws[index] > 0 && w > 0) invalid.add(id);
            else ws[index] = w;
        }

        List<Scored> scored = new ArrayList<>();
        boolean useMl = model.ready() && !majors.isEmpty()
                && majors.stream().allMatch(m -> model.hasMajor(String.valueOf(m.get("code"))));

        for (Map<String, Object> m : majors) {
            UUID id = (UUID) m.get("id");
            double[] w = weights.get(id);
            String code = String.valueOf(m.get("code"));
            Entry ref = "HUBT".equalsIgnoreCase(String.valueOf(m.get("universityCode")))
                    ? OfficialHubtCatalog.find(code) : null;

            Double ds = null, as = null, is = null, adm = null;
            boolean defaultDisc = false, defaultAcademic = false;
            double[] dw = m.get("dWeight") == null ? null : new double[]{
                    num(m.get("dWeight")), num(m.get("iWeight")),
                    num(m.get("sWeight")), num(m.get("cWeight"))
            };

            if (!valid(dw, 4) && ref != null) {
                dw = ReferenceMatching.disc(ref);
                defaultDisc = true;
            }
            if ((!valid(w, 5) || invalid.contains(id)) && ref != null) {
                w = ReferenceMatching.academic(ref);
                defaultAcademic = true;
            }
            if (valid(dw, 4)) ds = MatchingMath.discScore(x, dw);
            if (valid(w, 5) && (!invalid.contains(id) || defaultAcademic)) as = MatchingMath.academicScore(x, w);

            ComboEvaluation combo = ref != null ? HubtStudentRuleEngine.evaluateAdmissionFit(ref, rawMarks, profileCtx) : null;
            PracticalEvaluation practical = ref != null ? HubtStudentRuleEngine.evaluatePracticalFit(ref, profileCtx) : null;
            if (combo != null) adm = combo.compatibilityScore();

            if (useMl) {
                double mlRaw = model.predict(code, x);
                double total = (combo != null && practical != null)
                        ? HubtStudentRuleEngine.combineMlWithHubtGuardrails(mlRaw, combo.compatibilityScore(), practical.practicalScore())
                        : mlRaw;
                String reason = "Dự báo từ mô hình ML " + model.name()
                        + (combo != null ? " kết hợp đối chiếu tổ hợp " + combo.bestCombination() + " (" + combo.admissionLabel() + ") và học phí K31 HUBT." : ".");
                scored.add(new Scored(id, code, ds, as, null, adm, total, reason));
            } else if (ds != null && as != null) {
                if (ref != null) {
                    double evalInt = HubtStudentRuleEngine.evaluateInterestAndGoal(ref, declaredInterests, profileCtx.careerGoal());
                    is = evalInt < 0 ? null : evalInt;
                }
                double total;
                String reason;
                if (ref != null && combo != null && practical != null) {
                    total = HubtStudentRuleEngine.combineHubt5P(as, combo.compatibilityScore(), ds, is, practical.practicalScore());
                    reason = HubtStudentRuleEngine.buildExplanation(ref, x, w, effectiveInterests, combo, practical, defaultDisc || defaultAcademic);
                } else {
                    total = ReferenceMatching.combined(as, ds, is);
                    reason = "Đóng góp học tập nổi bật: " + ReferenceMatching.strongest(x, w) + ".";
                }
                scored.add(new Scored(id, code, ds, as, is, adm, total, reason));
            }
        }

        if (scored.isEmpty()) {
            throw new IllegalStateException("Chưa tìm thấy ngành đủ dữ liệu cho trường của tài khoản. Kiểm tra mã trường HUBT và trạng thái ngành ACTIVE.");
        }

        scored.sort(Comparator.comparingDouble(Scored::total).reversed()
                .thenComparing(Scored::code)
                .thenComparing(Scored::majorId));

        UUID runId = jdbc.queryForObject("""
                INSERT INTO hubt.recommendation_runs(
                    candidate_id, disc_attempt_id, academic_profile_version,
                    algorithm_type, model_name, model_version
                )
                VALUES (?, ?, ?, CAST(? AS hubt.recommendation_algorithm_type), ?, ?)
                RETURNING id
                """,
                UUID.class, uid, disc.get("attemptId"), academic.get("version"),
                useMl ? "MACHINE_LEARNING" : "WEIGHTED_SCORING",
                useMl ? model.name() : "HUBT_5P_PERSONALIZED_V5",
                useMl ? model.version() : version(effectiveInterests, profileCtx)
        );

        int rank = 1;
        for (Scored s : scored) {
            jdbc.update("""
                    INSERT INTO hubt.major_recommendations(
                        recommendation_run_id, major_id, rank_position,
                        disc_score, academic_score, interest_score,
                        admission_compatibility_score, total_score, explanation
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    runId, s.majorId(), rank++,
                    decimal(s.disc()), decimal(s.academic()), decimal(s.interest()),
                    decimal(s.admission()), decimal(s.total()), s.explanation()
            );
        }

        Map<String, Object> out = latest(uid);
        out.put("configuredMajorCount", scored.size());
        out.put("activeMajorCount", activeCount);
        out.put("excludedMajorCount", activeCount - scored.size());
        out.put("modelCoverageFallback", model.ready() && !useMl);
        return out;
    }

    /**
     * Live, read-only HUBT-5P / ML snapshot used by ChatContextService so AI always receives
     * synchronized Academic + DISC + Recommendation data even if the user hasn't clicked Regenerate yet.
     */
    public Map<String, Object> liveSnapshotForChat(UUID uid) {
        Map<String, Object> disc = latestDisc(uid);
        Map<String, Object> academic = latestAcademic(uid);
        StudentProfileContext profileCtx = loadProfileContext(uid);
        Map<String, Integer> declaredInterests = interests(uid);
        boolean hasAcademic = academicReady(academic);
        boolean hasDisc = Boolean.TRUE.equals(disc.get("found"));

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("hasAcademic", hasAcademic);
        out.put("hasDisc", hasDisc);
        out.put("disc", disc);
        out.put("academic", academic);
        out.put("profileContext", profileContextMap(profileCtx));
        out.put("interestLabels", declaredInterests.keySet().stream().map(ReferenceMatching.INTEREST_NAMES::get).toList());
        out.put("modelStatus", model.status());
        out.put("modelName", model.ready() ? model.name() : "HUBT_5P_PERSONALIZED_V5");

        if (hasAcademic) {
            double[] rawMarks = marks(academic);
            Map<String, Double> combos = HubtStudentRuleEngine.computeCombinationScores(rawMarks);
            out.put("combinationScores", combos);
            combos.entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .ifPresent(best -> {
                        double bonus = HubtStudentRuleEngine.effectivePriorityBonus(best.getValue(), profileCtx.priorityArea(), profileCtx.priorityObject());
                        out.put("bestCombination", best.getKey());
                        out.put("bestCombinationScore", Math.round(Math.min(30.0, best.getValue() + bonus) * 100.0) / 100.0);
                    });

            if (hasDisc) {
                double[] rawDisc = new double[]{
                        num(disc.get("dScore")), num(disc.get("iScore")),
                        num(disc.get("sScore")), num(disc.get("cScore"))
                };
                List<MajorEvaluation> evals = HubtStudentRuleEngine.simulateAllHubtMajors(rawMarks, rawDisc, declaredInterests, profileCtx);
                List<Map<String, Object>> top5 = new ArrayList<>();
                int rank = 1;
                for (MajorEvaluation ev : evals.stream().limit(5).toList()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("rank", rank++);
                    row.put("majorCode", ev.entry().code());
                    row.put("majorName", ev.entry().name());
                    row.put("group", ev.entry().group());
                    row.put("totalScore", ev.totalScore());
                    row.put("academicScore", ev.academicScore());
                    row.put("discScore", ev.discScore());
                    row.put("interestScore", ev.interestScore());
                    row.put("admissionCompatibilityScore", ev.combo().compatibilityScore());
                    row.put("bestCombination", ev.combo().bestCombination());
                    row.put("combinationScore", ev.combo().totalScore());
                    row.put("cutoffReference", ev.combo().cutoffReference());
                    row.put("admissionLabel", ev.combo().admissionLabel());
                    row.put("firstSemesterFee", ev.entry().firstSemesterFee());
                    row.put("tuitionFitLabel", ev.practical().tuitionFitLabel());
                    row.put("explanation", ev.explanation());
                    row.put("hubtStudentInsight", ev.hubtStudentInsight());
                    top5.add(row);
                }
                out.put("topRecommendations", top5);
                out.put("hasRecommendations", !top5.isEmpty());
                if (!top5.isEmpty()) {
                    out.put("topMajorName", top5.get(0).get("majorName"));
                    out.put("topMajorScore", top5.get(0).get("totalScore"));
                }
                return out;
            }
        }
        out.put("topRecommendations", List.of());
        out.put("hasRecommendations", false);
        return out;
    }

    private void attachHubtInsights(Map<String, Object> item, Entry entry, ComboEvaluation combo, PracticalEvaluation practical) {
        if (item.get("admissionCompatibilityScore") == null) {
            item.put("admissionCompatibilityScore", combo.compatibilityScore());
        }
        item.put("bestCombination", combo.bestCombination());
        item.put("combinationRawScore", combo.rawScore());
        item.put("priorityBonus", combo.priorityBonus());
        item.put("combinationScore", combo.totalScore());
        item.put("cutoffReference", combo.cutoffReference());
        item.put("cutoffMargin", combo.margin());
        item.put("admissionMethodLabel", combo.methodLabel());
        item.put("admissionStatus", combo.admissionStatus());
        item.put("admissionLabel", combo.admissionLabel());
        item.put("estimatedCulturalOnly", combo.estimatedCulturalOnly());
        item.put("practicalFitScore", practical.practicalScore());
        item.put("tuitionFitLabel", practical.tuitionFitLabel());
        item.put("budgetWarning", practical.budgetWarning());
        item.put("hubtStudentInsight", HubtStudentRuleEngine.buildStudentInsight(entry, combo, practical));
    }

    public StudentProfileContext loadProfileContext(UUID uid) {
        try {
            List<Map<String, Object>> rows = jdbc.queryForList("""
                    SELECT priority_area, priority_object, preferred_admission_method,
                           preferred_combination, tuition_budget_tier, academic_conduct_rank,
                           hubt_orientation, career_goal
                    FROM hubt.candidate_profiles
                    WHERE user_id = ?
                    ORDER BY updated_at DESC
                    LIMIT 1
                    """, uid);
            if (rows.isEmpty()) return StudentProfileContext.defaults();
            Map<String, Object> r = rows.get(0);
            return new StudentProfileContext(
                    strOr(r.get("priority_area"), "KV3"),
                    strOr(r.get("priority_object"), "NONE"),
                    strOr(r.get("preferred_admission_method"), "100"),
                    strOr(r.get("preferred_combination"), "AUTO"),
                    strOr(r.get("tuition_budget_tier"), "8M_TO_12M"),
                    strOr(r.get("academic_conduct_rank"), "KHA"),
                    strOr(r.get("hubt_orientation"), "UNDECIDED"),
                    r.get("career_goal") == null ? null : String.valueOf(r.get("career_goal"))
            );
        } catch (Exception ignored) {
            return StudentProfileContext.defaults();
        }
    }

    private Map<String, Object> profileContextMap(StudentProfileContext ctx) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("priorityArea", ctx.priorityArea());
        m.put("priorityObject", ctx.priorityObject());
        m.put("preferredAdmissionMethod", ctx.preferredMethod());
        m.put("preferredCombination", ctx.preferredCombination());
        m.put("tuitionBudgetTier", ctx.tuitionBudgetTier());
        m.put("academicConductRank", ctx.academicConductRank());
        m.put("hubtOrientation", ctx.hubtOrientation());
        return m;
    }

    private Map<String, Integer> interests(UUID uid) {
        Map<String, Integer> out = new TreeMap<>();
        for (var row : jdbc.queryForList("SELECT interest_code, level::text AS level FROM hubt.candidate_interests WHERE candidate_id = ?", uid)) {
            String code = String.valueOf(row.get("interest_code")).toUpperCase(Locale.ROOT);
            if (ReferenceMatching.INTEREST_NAMES.containsKey(code)) {
                int level = ReferenceMatching.level(String.valueOf(row.get("level")));
                if (level > 0) out.put(code, level);
            }
        }
        return out;
    }

    private String version(Map<String, Integer> interests, StudentProfileContext ctx) {
        String sig = interests + "|" + ctx.priorityArea() + "|" + ctx.priorityObject() + "|"
                + ctx.preferredMethod() + "|" + ctx.preferredCombination() + "|"
                + ctx.tuitionBudgetTier() + "|" + ctx.academicConductRank() + "|" + ctx.hubtOrientation();
        return "5.0-" + Integer.toUnsignedString(sig.hashCode(), 16);
    }

    private boolean valid(double[] w, int n) {
        return w != null && w.length == n
                && Arrays.stream(w).allMatch(v -> Double.isFinite(v) && v >= 0 && v <= 1)
                && Math.abs(Arrays.stream(w).sum() - 1) < 0.0001;
    }

    private Map<String, Object> latestDisc(UUID uid) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT ds.attempt_id AS "attemptId", ds.d_score AS "dScore", ds.i_score AS "iScore",
                       ds.s_score AS "sScore", ds.c_score AS "cScore",
                       ds.primary_type AS "primaryType", ds.secondary_type AS "secondaryType",
                       ds.profile_code AS "profileCode", ds.interpretation
                FROM hubt.disc_scores ds
                JOIN hubt.test_attempts ta ON ta.id = ds.attempt_id
                WHERE ta.user_id = ? AND ta.status::text = 'COMPLETED'
                ORDER BY ta.submitted_at DESC NULLS LAST, ds.created_at DESC
                LIMIT 1
                """, uid);
        if (rows.isEmpty()) return Map.of("found", false);
        Map<String, Object> out = new LinkedHashMap<>(rows.get(0));
        out.put("found", true);
        return out;
    }

    private Map<String, Object> latestAcademic(UUID uid) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT version, math_score, literature_score, foreign_language_score,
                       physics_score, chemistry_score, natural_science_score,
                       social_science_score, technology_score, average_score
                FROM hubt.candidate_academic_profiles
                WHERE candidate_id = ?
                ORDER BY version DESC
                LIMIT 1
                """, uid);
        return rows.isEmpty() ? Map.of() : rows.get(0);
    }

    private boolean academicReady(Map<String, Object> a) {
        return List.of("math_score", "literature_score", "foreign_language_score", "physics_score", "chemistry_score")
                .stream().allMatch(k -> a.get(k) != null);
    }

    private double[] marks(Map<String, Object> a) {
        return new double[]{
                num(a.get("math_score")), num(a.get("literature_score")),
                num(a.get("foreign_language_score")), num(a.get("physics_score")),
                num(a.get("chemistry_score"))
        };
    }

    private String strOr(Object v, String fallback) {
        if (v == null) return fallback;
        String s = String.valueOf(v).trim();
        return s.isBlank() ? fallback : s;
    }

    private double num(Object v) { return v == null ? 0 : Double.parseDouble(String.valueOf(v)); }

    private BigDecimal decimal(Double v) { return v == null ? null : BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP); }

    private record Scored(
            UUID majorId, String code, Double disc, Double academic,
            Double interest, Double admission, double total, String explanation
    ) {}
}
