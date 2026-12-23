package com.hubt.assistant.admin.matching;

import com.hubt.assistant.candidate.recommendation.service.MatchingMath;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@RestController
@PreAuthorize("hasRole('SYSTEM_ADMIN')")
@RequestMapping("/api/v1/admin/matching-profiles")
public class AdminMatchingProfileController {
    private final JdbcTemplate jdbc;
    public AdminMatchingProfileController(JdbcTemplate jdbc){this.jdbc=jdbc;}
    @GetMapping
    public Map<String,Object> options(){
        List<Map<String,Object>> subjects=new ArrayList<>();
        for(Map<String,Object> s:jdbc.queryForList("SELECT id,code,name FROM hubt.subjects ORDER BY name")){
            int i=MatchingMath.subjectIndex(String.valueOf(s.get("code")),String.valueOf(s.get("name")));
            if(i>=0){Map<String,Object> row=new LinkedHashMap<>(s);row.put("feature",MatchingMath.FEATURES[i]);subjects.add(row);}
        }
        return Map.of("success",true,"data",Map.of("majors",jdbc.queryForList("SELECT id,code,name FROM hubt.majors WHERE deleted_at IS NULL AND status::text='ACTIVE' ORDER BY name"),"subjects",subjects));
    }
    @GetMapping("/{id}")
    public Map<String,Object> get(@PathVariable UUID id){
        requireMajor(id,false);
        List<Map<String,Object>> disc=jdbc.queryForList("""
          SELECT d_weight AS d,i_weight AS i,s_weight AS s,c_weight AS c,version
          FROM hubt.major_disc_profiles WHERE major_id=? AND effective_from<=CURRENT_DATE
          AND (effective_to IS NULL OR effective_to>=CURRENT_DATE) ORDER BY version DESC LIMIT 1
          """,id);
        List<Map<String,Object>> academics=jdbc.queryForList("""
          SELECT subject_id AS "subjectId",weight,minimum_recommended_score AS "minimumRecommendedScore"
          FROM hubt.major_academic_requirements WHERE major_id=? ORDER BY subject_id
          """,id);
        return Map.of("success",true,"data",Map.of("disc",disc.isEmpty()?Map.of():disc.get(0),"academics",academics));
    }
    @PutMapping("/{id}")
    @Transactional
    public Map<String,Object> save(@PathVariable UUID id,@RequestBody Profile req){
        requireMajor(id,true);
        if(req==null||req.disc()==null||req.academics()==null||req.academics().isEmpty())throw new IllegalArgumentException("Cần trọng số DISC và học lực.");
        BigDecimal[] d={weight(req.disc().d()),weight(req.disc().i()),weight(req.disc().s()),weight(req.disc().c())};
        requireSum(Arrays.asList(d));
        Set<UUID> ids=new HashSet<>();Set<Integer> features=new HashSet<>();List<Academic> rows=new ArrayList<>();
        for(Academic a:req.academics()){
            if(a==null||a.subjectId()==null||!ids.add(a.subjectId()))throw new IllegalArgumentException("Không được trùng môn học.");
            List<Map<String,Object>> s=jdbc.queryForList("SELECT code,name FROM hubt.subjects WHERE id=?",a.subjectId());
            if(s.isEmpty())throw new IllegalArgumentException("Môn học không tồn tại.");
            int feature=MatchingMath.subjectIndex(String.valueOf(s.get(0).get("code")),String.valueOf(s.get(0).get("name")));
            if(feature<0||!features.add(feature))throw new IllegalArgumentException("Chỉ dùng 5 môn THPT hỗ trợ; không chọn trùng nhóm môn.");
            rows.add(new Academic(a.subjectId(),weight(a.weight())));
        }
        requireSum(rows.stream().map(Academic::weight).toList());
        Integer next=jdbc.queryForObject("SELECT COALESCE(MAX(version),0)+1 FROM hubt.major_disc_profiles WHERE major_id=?",Integer.class,id);
        jdbc.update("""
          INSERT INTO hubt.major_disc_profiles(major_id,d_weight,i_weight,s_weight,c_weight,version,effective_from)
          VALUES(?,?,?,?,?,?,CURRENT_DATE)
          """,id,d[0],d[1],d[2],d[3],next);
        // Preserve minimum score when updating existing rows; remove only weights explicitly removed by admin.
        for(Map<String,Object> row:jdbc.queryForList("SELECT subject_id FROM hubt.major_academic_requirements WHERE major_id=?",id)){
            UUID subject=(UUID)row.get("subject_id");if(!ids.contains(subject))jdbc.update("DELETE FROM hubt.major_academic_requirements WHERE major_id=? AND subject_id=?",id,subject);
        }
        for(Academic row:rows)jdbc.update("""
          INSERT INTO hubt.major_academic_requirements(major_id,subject_id,weight) VALUES(?,?,?)
          ON CONFLICT(major_id,subject_id) DO UPDATE SET weight=EXCLUDED.weight
          """,id,row.subjectId(),row.weight());
        return get(id);
    }
    private void requireMajor(UUID id,boolean lock){
        List<Map<String,Object>> rows=jdbc.queryForList("SELECT id FROM hubt.majors WHERE id=? AND deleted_at IS NULL"+(lock?" FOR UPDATE":""),id);
        if(rows.isEmpty())throw new IllegalArgumentException("Không tìm thấy ngành.");
    }
    private static BigDecimal weight(BigDecimal w){
        if(w==null||w.signum()<0||w.compareTo(BigDecimal.ONE)>0)throw new IllegalArgumentException("Trọng số từ 0 đến 1.");
        try{return w.setScale(4,RoundingMode.UNNECESSARY);}catch(ArithmeticException e){throw new IllegalArgumentException("Tối đa 4 chữ số thập phân.");}
    }
    private static void requireSum(List<BigDecimal> values){
        if(values.stream().reduce(BigDecimal.ZERO,BigDecimal::add).compareTo(BigDecimal.ONE)!=0)throw new IllegalArgumentException("Tổng trọng số mỗi nhóm phải bằng 1.");
    }
    public record Disc(BigDecimal d,BigDecimal i,BigDecimal s,BigDecimal c){}
    public record Academic(UUID subjectId,BigDecimal weight){}
    public record Profile(Disc disc,List<Academic> academics){}
}
