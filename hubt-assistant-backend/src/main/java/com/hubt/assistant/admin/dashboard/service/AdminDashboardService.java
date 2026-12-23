package com.hubt.assistant.admin.dashboard.service;
import org.springframework.jdbc.core.JdbcTemplate; import org.springframework.stereotype.Service; import java.util.*;
@Service public class AdminDashboardService{
 private final JdbcTemplate jdbc; public AdminDashboardService(JdbcTemplate j){jdbc=j;}
 private long c(String t){try{Long n=jdbc.queryForObject("select count(*) from "+t,Long.class);return n==null?0:n;}catch(Exception e){return 0;}}
 public Map<String,Object> overview(){Map<String,Object> m=new LinkedHashMap<>();m.put("users",c("hubt.users"));m.put("candidateProfiles",c("hubt.candidate_profiles"));m.put("majors",c("hubt.majors"));m.put("admissionPlans",c("hubt.major_admission_plans"));m.put("chatSessions",c("hubt.chat_sessions"));return m;}
 public Map<String,Object> admission(){Map<String,Object> m=new LinkedHashMap<>();m.put("years",c("hubt.admission_years"));m.put("rounds",c("hubt.admission_rounds"));m.put("methods",c("hubt.admission_methods"));m.put("plans",c("hubt.major_admission_plans"));return m;}
 public Map<String,Object> candidates(){Map<String,Object> m=new LinkedHashMap<>();m.put("profiles",c("hubt.candidate_profiles"));m.put("interests",c("hubt.candidate_interests"));m.put("academic",c("hubt.candidate_academic_profile"));return m;}
}
