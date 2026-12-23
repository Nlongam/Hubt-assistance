package com.hubt.assistant.publiccatalog.service;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public final class OfficialHubtCatalog {
    public static final String SOURCE = "https://tuyensinh.hubt.edu.vn/wp-content/uploads/2026/03/TT_TS_2026_Full_Final_2026_05_19.pdf";
    public static final String FEE_SOURCE = "https://tuyensinh.hubt.edu.vn/wp-content/uploads/2026/08/HocPhi_K31.pdf";
    public static final String CUTOFF_SOURCE = "https://tuyensinh.hubt.edu.vn/tin-tuc/thong-bao-diem-trung-tuyen-vao-dai-hoc-chinh-quy-nam-2026/";

    private record K31Notice(int firstSemesterFee, int initialPayment, double cutoffExam, double cutoffTranscript, String minAcademicRank) {}

    // Verified K31 2026 notices (119/TB-BGH tuition & 120/TB-KDCN admission cutoffs, scale 30).
    private static final Map<String, K31Notice> K31_NOTICES = Map.ofEntries(
            Map.entry("7210403", new K31Notice(7700000, 10045000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7340101", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7340120", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7340201", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7340301", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7380107", new K31Notice(7300000, 9645000, 20.0, 21.9, "KHA")),
            Map.entry("7480201", new K31Notice(9840000, 12185000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7510203", new K31Notice(9900000, 12245000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7510205", new K31Notice(9840000, 12185000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7510301", new K31Notice(9840000, 12185000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7510406", new K31Notice(9840000, 12185000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7580101", new K31Notice(9840000, 12185000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7580106", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7580108", new K31Notice(7700000, 10045000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7580201", new K31Notice(9840000, 12185000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7720101", new K31Notice(39730000, 42150000, 22.0, 23.5, "GIOI")),
            Map.entry("7720201", new K31Notice(15880000, 18260000, 20.0, 21.9, "GIOI")),
            Map.entry("7720301", new K31Notice(15800000, 18145000, 18.0, 19.5, "KHA")),
            Map.entry("7720501", new K31Notice(49920000, 52340000, 22.0, 23.5, "GIOI")),
            Map.entry("7220201", new K31Notice(7700000, 10045000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7220202", new K31Notice(7700000, 10045000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7220204", new K31Notice(7700000, 10045000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7310101", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7310205", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7810103", new K31Notice(7300000, 9645000, 15.0, 15.5, "TRUNG_BINH")),
            Map.entry("7850101", new K31Notice(9840000, 12185000, 15.0, 15.5, "TRUNG_BINH"))
    );

    public record Entry(
            String code,
            String name,
            int quota,
            List<String> combinations,
            int tuitionPerCredit,
            int tuitionPerSemester,
            int semesters,
            String group,
            Set<String> interests,
            String overview,
            String careers,
            int firstSemesterFee,
            int initialPayment,
            double cutoffExam,
            double cutoffTranscript,
            String minAcademicRank
    ) {
        public boolean isHealthGroup() { return "Sức khỏe".equals(group); }
        public boolean isTalentRequired() { return "Sáng tạo & thiết kế".equals(group); }

        public Map<String, Object> info() {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("year", 2026);
            m.put("sourceDate", "2026-05-19");
            m.put("feeNoticeDate", "2026-08-11");
            m.put("cutoffNoticeDate", "2026-08-11");
            m.put("source", SOURCE);
            m.put("feeSource", FEE_SOURCE);
            m.put("cutoffSource", CUTOFF_SOURCE);
            m.put("code", code);
            m.put("name", name);
            m.put("quota", quota);
            m.put("combinations", combinations);
            m.put("tuitionPerCredit", tuitionPerCredit);
            m.put("tuitionPerSemester", tuitionPerSemester);
            m.put("firstSemesterFee", firstSemesterFee);
            m.put("initialPayment", initialPayment);
            m.put("cutoffExam", cutoffExam);
            m.put("cutoffTranscript", cutoffTranscript);
            m.put("minAcademicRank", minAcademicRank);
            m.put("talentRequired", isTalentRequired());
            m.put("semesters", semesters);
            m.put("methods", isHealthGroup()
                    ? List.of("100 – Điểm thi tốt nghiệp THPT", "200 – Kết quả học tập THPT")
                    : isTalentRequired()
                    ? List.of("100 – Điểm thi tốt nghiệp THPT", "200 – Kết quả học tập THPT", "405 – Điểm thi THPT kết hợp năng khiếu", "406 – Học bạ kết hợp năng khiếu")
                    : List.of("100 – Điểm thi tốt nghiệp THPT", "200 – Kết quả học tập THPT", "402 – TSA hoặc HSA"));
            m.put("group", group);
            m.put("overview", overview);
            m.put("careers", careers);
            if ("7340201".equals(code)) {
                m.put("specialties", List.of("7340201-1 Ngân hàng (185)", "7340201-2 Tài chính (185)"));
            }
            return m;
        }
    }

    private static final Map<String, Entry> DATA = load();

    private OfficialHubtCatalog() {}

    private static Map<String, Entry> load() {
        Map<String, Entry> out = new LinkedHashMap<>();
        try (var in = Objects.requireNonNull(OfficialHubtCatalog.class.getResourceAsStream("/catalog/hubt-2026.tsv"));
             var reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            for (String line; (line = reader.readLine()) != null; ) {
                if (line.isBlank()) continue;
                String[] a = line.split("\t", -1);
                if (a.length != 11) throw new IllegalStateException("Invalid catalog row");
                int tuitionPerSem = Integer.parseInt(a[5]);
                K31Notice k31 = K31_NOTICES.getOrDefault(
                        a[0],
                        new K31Notice(tuitionPerSem, tuitionPerSem + 2345000, 15.0, 15.5, "TRUNG_BINH")
                );
                Entry e = new Entry(
                        a[0], a[1], Integer.parseInt(a[2]), List.of(a[3].split(" ")),
                        Integer.parseInt(a[4]), tuitionPerSem, Integer.parseInt(a[6]),
                        a[7], Set.of(a[8].split(" ")), a[9], a[10],
                        k31.firstSemesterFee(), k31.initialPayment(), k31.cutoffExam(), k31.cutoffTranscript(), k31.minAcademicRank()
                );
                if (out.put(e.code(), e) != null) throw new IllegalStateException("Duplicate catalog code");
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        if (out.size() != 26) throw new IllegalStateException("Incomplete catalog");
        return Collections.unmodifiableMap(out);
    }

    public static Entry find(String code) { return DATA.get(code); }
    public static Collection<Entry> entries() { return DATA.values(); }
    public static void enrich(Map<String, Object> row, String code) {
        Entry e = find(String.valueOf(row.get(code)));
        if (e != null) row.put("official", e.info());
    }
}
