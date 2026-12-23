package com.hubt.assistant.admin.dashboard.controller;
import com.hubt.assistant.admin.dashboard.service.AdminDashboardService; import org.springframework.http.ResponseEntity; import org.springframework.web.bind.annotation.*; import java.util.Map;
@RestController @RequestMapping("/api/v1/admin/dashboard")
public class AdminDashboardController{
 private final AdminDashboardService s; public AdminDashboardController(AdminDashboardService s){this.s=s;}
 @GetMapping("/overview") public ResponseEntity<?> overview(){return ResponseEntity.ok(Map.of("success",true,"data",s.overview()));}
 @GetMapping("/admission") public ResponseEntity<?> admission(){return ResponseEntity.ok(Map.of("success",true,"data",s.admission()));}
 @GetMapping("/candidates") public ResponseEntity<?> candidates(){return ResponseEntity.ok(Map.of("success",true,"data",s.candidates()));}
}
