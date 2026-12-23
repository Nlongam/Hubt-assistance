package com.hubt.assistant.candidate.recommendation.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import com.hubt.assistant.publiccatalog.service.OfficialHubtCatalog;

@Service
public class CandidateRecommendationService {
    private final JdbcTemplate jdbc;
    private final PortableModelService model;
    public CandidateRecommendationService(JdbcTemplate jdbc, PortableModelService model){this.jdbc=jdbc;this.model=model;}

    public Map<String,Object> latest(UUID uid){
        Map<String,Object> disc=latestDisc(uid);
        Map<String,Object> academic=latestAcademic(uid);
        List<Map<String,Object>> runs=jdbc.queryForList("""
          SELECT id,generated_at AS "generatedAt",disc_attempt_id AS "discAttemptId",
          academic_profile_version AS "academicProfileVersion",algorithm_type::text AS "algorithmType",
          model_name AS "modelName",model_version AS "modelVersion"
          FROM hubt.recommendation_runs WHERE candidate_id=? ORDER BY generated_at DESC,id DESC LIMIT 1
          """,uid);
        Map<String,Object> out=new LinkedHashMap<>();
        out.put("disc",disc);out.put("academicReady",academicReady(academic));
        out.put("modelStatus",model.status());
        var interests=interests(uid);
        out.put("interestCount",interests.size());
        out.put("interestLabels",interests.keySet().stream().map(ReferenceMatching.INTEREST_NAMES::get).toList());
        if(runs.isEmpty()){
            out.put("ready",false);out.put("recommendations",List.of());
            out.put("message","Hãy nhập đủ năm điểm THPT, hoàn thành DISC và bấm Tính gợi ý.");
            return out;
        }
        Map<String,Object> run=runs.get(0);
        UUID runId=(UUID)run.get("id");
        List<Map<String,Object>> items=jdbc.queryForList("""
            SELECT mr.id,mr.major_id AS "majorId",m.code AS "majorCode",m.name AS "majorName",f.name AS "facultyName",
                   mr.rank_position AS "rankPosition",mr.disc_score AS "discScore",mr.academic_score AS "academicScore",
                   mr.total_score AS "totalScore",mr.interest_score AS "interestScore",mr.explanation,
                   u.code AS "universityCode"
            FROM hubt.major_recommendations mr JOIN hubt.majors m ON m.id=mr.major_id
            LEFT JOIN hubt.faculties f ON f.id=m.faculty_id
            JOIN hubt.universities u ON u.id=m.university_id
            WHERE mr.recommendation_run_id=? ORDER BY mr.rank_position
            """,runId);
        for(var item:items) if("HUBT".equalsIgnoreCase(String.valueOf(item.get("universityCode"))))OfficialHubtCatalog.enrich(item,"majorCode");
        out.putAll(run);out.put("runId",runId);out.put("ready",!items.isEmpty());out.put("recommendations",items);
        out.put("stale",!Objects.equals(run.get("discAttemptId"),disc.get("attemptId")) ||
                  !Objects.equals(run.get("academicProfileVersion"),academic.get("version")) ||
                  ("WEIGHTED_SCORING".equals(run.get("algorithmType")) &&
                  !Objects.equals(run.get("modelVersion"),version(interests))));
        return out;
    }

    @Transactional
    public Map<String,Object> generate(UUID uid){
        Map<String,Object> disc=latestDisc(uid), academic=latestAcademic(uid);
        if(!Boolean.TRUE.equals(disc.get("found"))) throw new IllegalStateException("Bạn cần hoàn thành bài DISC.");
        if(!academicReady(academic)) throw new IllegalStateException("Bạn cần lưu đủ điểm Toán, Văn, Anh, Lý và Hóa trong hồ sơ học tập.");
        double[] x=MatchingMath.normalize(marks(academic),new double[]{
            num(disc.get("dScore")),num(disc.get("iScore")),num(disc.get("sScore")),num(disc.get("cScore"))});
        List<Map<String,Object>> majors=jdbc.queryForList("""
            SELECT m.id,m.code,m.name,u.code AS "universityCode",mdp.d_weight AS "dWeight",mdp.i_weight AS "iWeight",
                   mdp.s_weight AS "sWeight",mdp.c_weight AS "cWeight"
            FROM hubt.majors m JOIN hubt.universities u ON u.id=m.university_id LEFT JOIN LATERAL (
              SELECT * FROM hubt.major_disc_profiles p WHERE p.major_id=m.id
              AND p.effective_from<=CURRENT_DATE AND (p.effective_to IS NULL OR p.effective_to>=CURRENT_DATE)
              ORDER BY p.version DESC LIMIT 1
            ) mdp ON TRUE WHERE m.deleted_at IS NULL AND m.status::text='ACTIVE'
            AND m.university_id=(SELECT university_id FROM hubt.users WHERE id=?)
            """,uid);
        int activeCount=majors.size();
        // HUBT: only the verified 2026 catalog; do not rank stray test majors.
        majors=majors.stream().filter(m->!"HUBT".equalsIgnoreCase(String.valueOf(m.get("universityCode")))||
             OfficialHubtCatalog.find(String.valueOf(m.get("code")))!=null).toList();
        Map<String,Integer> interests=interests(uid);
        Map<UUID,double[]> weights=new HashMap<>();Set<UUID> invalid=new HashSet<>();
        for(Map<String,Object> row:jdbc.queryForList("""
          SELECT r.major_id AS "majorId",s.code,s.name,r.weight
          FROM hubt.major_academic_requirements r JOIN hubt.subjects s ON s.id=r.subject_id
          """)){
            UUID id=(UUID)row.get("majorId");
            int index=MatchingMath.subjectIndex(String.valueOf(row.get("code")),String.valueOf(row.get("name")));
            double w=num(row.get("weight"));
            if(index<0){if(w>0)invalid.add(id);continue;}
            double[] ws=weights.computeIfAbsent(id,k->new double[5]);
            if(ws[index]>0&&w>0)invalid.add(id);else ws[index]=w;
        }
        List<Scored> scored=new ArrayList<>();
        boolean useMl=model.ready()&&!majors.isEmpty()&&majors.stream().allMatch(m->model.hasMajor(String.valueOf(m.get("code"))));
        for(Map<String,Object> m:majors){
            UUID id=(UUID)m.get("id");double[] w=weights.get(id);
            String code=String.valueOf(m.get("code"));
            var ref="HUBT".equalsIgnoreCase(String.valueOf(m.get("universityCode")))?OfficialHubtCatalog.find(code):null;
            Double ds=null,as=null,is=null;
            boolean defaultDisc=false,defaultAcademic=false;
            double[] dw=m.get("dWeight")==null?null:new double[]{num(m.get("dWeight")),num(m.get("iWeight")),num(m.get("sWeight")),num(m.get("cWeight"))};
            if(!valid(dw,4)&&ref!=null){dw=ReferenceMatching.disc(ref);defaultDisc=true;}
            if((!valid(w,5)||invalid.contains(id))&&ref!=null){w=ReferenceMatching.academic(ref);defaultAcademic=true;}
            if(valid(dw,4))ds=MatchingMath.discScore(x,dw);
            if(valid(w,5)&&(!invalid.contains(id)||defaultAcademic))as=MatchingMath.academicScore(x,w);
            if(useMl){
                double total=model.predict(code,x);
                scored.add(new Scored(id,code,ds,as,null,total,"Điểm dự báo từ mô hình "+model.name()+" sử dụng 5 điểm THPT và DISC; sở thích không tham gia mô hình này. Không phải xác suất trúng tuyển."));
            }else if(ds!=null&&as!=null){
                if(ref!=null&&!interests.isEmpty())is=ReferenceMatching.interest(ref,interests);
                String reason="Đóng góp học tập nổi bật: "+ReferenceMatching.strongest(x,w)+". ";
                if(ref!=null&&!interests.isEmpty()){
                    var matched=ref.interests().stream().filter(interests::containsKey).sorted().map(ReferenceMatching.INTEREST_NAMES::get).toList();
                    reason+=matched.isEmpty()?"Chưa có giao điểm với sở thích đã lưu. ":"Sở thích liên quan: "+String.join(", ",matched)+". ";
                }
                reason+=(defaultDisc||defaultAcademic)?"Có sử dụng trọng số định hướng tham chiếu V4.9, chưa kiểm định thực nghiệm. ":"Sử dụng trọng số ngành do quản trị viên cấu hình. ";
                if(ref!=null&&ref.group().equals("Sức khỏe"))reason+="Chưa đánh giá điểm Sinh học và điều kiện riêng ngành sức khỏe. ";
                if(ref!=null&&ref.group().equals("Sáng tạo & thiết kế"))reason+="Chưa đánh giá năng khiếu chuyên ngành. ";
                scored.add(new Scored(id,code,ds,as,is,ReferenceMatching.combined(as,ds,is),reason));
            }
        }
        if(scored.isEmpty()) throw new IllegalStateException("Chưa tìm thấy ngành đủ dữ liệu cho trường của tài khoản. Kiểm tra mã trường HUBT, nhật ký nhập danh mục V4.9 và trạng thái ngành ACTIVE.");
        scored.sort(Comparator.comparingDouble(Scored::total).reversed().thenComparing(Scored::code).thenComparing(Scored::majorId));
        UUID runId=jdbc.queryForObject("""
          INSERT INTO hubt.recommendation_runs(candidate_id,disc_attempt_id,academic_profile_version,algorithm_type,model_name,model_version)
          VALUES (?,?,?,CAST(? AS hubt.recommendation_algorithm_type),?,?) RETURNING id
          """,UUID.class,uid,disc.get("attemptId"),academic.get("version"),
          useMl?"MACHINE_LEARNING":"WEIGHTED_SCORING",useMl?model.name():"THPT_DISC_INTEREST_V49",useMl?model.version():version(interests));
        int rank=1;
        for(Scored s:scored){
            jdbc.update("""
                INSERT INTO hubt.major_recommendations(recommendation_run_id,major_id,rank_position,disc_score,academic_score,interest_score,total_score,explanation)
                VALUES (?,?,?,?,?,?,?,?)
                """,runId,s.majorId(),rank++,decimal(s.disc()),decimal(s.academic()),decimal(s.interest()),decimal(s.total()),s.explanation());
        }
        Map<String,Object> out=latest(uid);
        out.put("configuredMajorCount",scored.size());out.put("activeMajorCount",activeCount);
        out.put("excludedMajorCount",activeCount-scored.size());
        out.put("modelCoverageFallback",model.ready()&&!useMl);
        return out;
    }
    private Map<String,Integer> interests(UUID uid){
        Map<String,Integer> out=new TreeMap<>();
        for(var row:jdbc.queryForList("SELECT interest_code,level::text AS level FROM hubt.candidate_interests WHERE candidate_id=?",uid)){
            String code=String.valueOf(row.get("interest_code")).toUpperCase(Locale.ROOT);
            if(ReferenceMatching.INTEREST_NAMES.containsKey(code)){
                int level=ReferenceMatching.level(String.valueOf(row.get("level")));
                if(level>0)out.put(code,level);
            }
        }
        return out;
    }
    private String version(Map<String,Integer> interests){return "4.9-"+Integer.toUnsignedString(interests.toString().hashCode(),16);}
    private boolean valid(double[] w,int n){
        return w!=null&&w.length==n&&Arrays.stream(w).allMatch(v->Double.isFinite(v)&&v>=0&&v<=1)&&Math.abs(Arrays.stream(w).sum()-1)<0.0001;
    }
    private Map<String,Object> latestDisc(UUID uid){
        List<Map<String,Object>> rows=jdbc.queryForList("""
           SELECT ds.attempt_id AS "attemptId",ds.d_score AS "dScore",ds.i_score AS "iScore",ds.s_score AS "sScore",ds.c_score AS "cScore",
           ds.primary_type AS "primaryType",ds.secondary_type AS "secondaryType",ds.profile_code AS "profileCode"
           FROM hubt.disc_scores ds JOIN hubt.test_attempts ta ON ta.id=ds.attempt_id
           WHERE ta.user_id=? AND ta.status::text='COMPLETED' ORDER BY ta.submitted_at DESC NULLS LAST,ds.created_at DESC LIMIT 1
           """,uid);
        if(rows.isEmpty())return Map.of("found",false);
        Map<String,Object> out=new LinkedHashMap<>(rows.get(0));out.put("found",true);return out;
    }
    private Map<String,Object> latestAcademic(UUID uid){
        List<Map<String,Object>> rows=jdbc.queryForList("""
          SELECT version,math_score,literature_score,foreign_language_score,physics_score,chemistry_score
          FROM hubt.candidate_academic_profiles WHERE candidate_id=? ORDER BY version DESC LIMIT 1
          """,uid);
        return rows.isEmpty()?Map.of():rows.get(0);
    }
    private boolean academicReady(Map<String,Object> a){
        return List.of("math_score","literature_score","foreign_language_score","physics_score","chemistry_score").stream().allMatch(k->a.get(k)!=null);
    }
    private double[] marks(Map<String,Object>a){
        return new double[]{num(a.get("math_score")),num(a.get("literature_score")),num(a.get("foreign_language_score")),num(a.get("physics_score")),num(a.get("chemistry_score"))};
    }
    private double num(Object v){return v==null?0:Double.parseDouble(String.valueOf(v));}
    private BigDecimal decimal(Double v){return v==null?null:BigDecimal.valueOf(v).setScale(2,RoundingMode.HALF_UP);}
    private record Scored(UUID majorId,String code,Double disc,Double academic,Double interest,double total,String explanation){}
}
