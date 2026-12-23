package com.hubt.assistant.admin.manage.controller;

import com.hubt.assistant.admin.manage.service.AdminManagementService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/management")
public class AdminManagementController {

    private final AdminManagementService service;

    public AdminManagementController(AdminManagementService service) {
        this.service = service;
    }

    private ResponseEntity<Map<String, Object>> ok(Object data) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("data", data);
        response.put("timestamp", OffsetDateTime.now());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/meta")
    public ResponseEntity<Map<String, Object>> meta() {
        return ok(service.getMeta());
    }

    @GetMapping("/users")
    public ResponseEntity<Map<String, Object>> users(
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ok(service.getUsers(keyword, status, page, size));
    }

    @PostMapping("/users")
    public ResponseEntity<Map<String, Object>> createUser(@RequestBody Map<String, Object> body) {
        return ok(service.createUser(body));
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<Map<String, Object>> updateUser(
            @PathVariable UUID id,
            @RequestBody Map<String, Object> body
    ) {
        return ok(service.updateUser(id, body));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<Map<String, Object>> updateUserStatus(
            @PathVariable UUID id,
            @RequestBody Map<String, Object> body
    ) {
        return ok(service.updateUserStatus(id, body));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Map<String, Object>> deleteUser(@PathVariable UUID id) {
        return ok(service.deleteUser(id));
    }

    @GetMapping("/candidates")
    public ResponseEntity<Map<String, Object>> candidates(
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ok(service.getCandidates(keyword, status, page, size));
    }

    @PostMapping("/candidates")
    public ResponseEntity<Map<String, Object>> createCandidate(@RequestBody Map<String, Object> body) {
        return ok(service.createCandidate(body));
    }

    @PutMapping("/candidates/{userId}")
    public ResponseEntity<Map<String, Object>> updateCandidate(
            @PathVariable UUID userId,
            @RequestBody Map<String, Object> body
    ) {
        return ok(service.updateCandidate(userId, body));
    }

    @DeleteMapping("/candidates/{userId}")
    public ResponseEntity<Map<String, Object>> deleteCandidate(@PathVariable UUID userId) {
        return ok(service.deleteUser(userId));
    }

    @GetMapping("/majors")
    public ResponseEntity<Map<String, Object>> majors(
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ok(service.getMajors(keyword, status, page, size));
    }

    @PostMapping("/majors")
    public ResponseEntity<Map<String, Object>> createMajor(@RequestBody Map<String, Object> body) {
        return ok(service.createMajor(body));
    }

    @PutMapping("/majors/{id}")
    public ResponseEntity<Map<String, Object>> updateMajor(
            @PathVariable UUID id,
            @RequestBody Map<String, Object> body
    ) {
        return ok(service.updateMajor(id, body));
    }

    @DeleteMapping("/majors/{id}")
    public ResponseEntity<Map<String, Object>> deleteMajor(@PathVariable UUID id) {
        return ok(service.deleteMajor(id));
    }

    @GetMapping("/disc/tests")
    public ResponseEntity<Map<String, Object>> discTests() {
        return ok(service.getDiscTests());
    }

    @PostMapping("/disc/tests")
    public ResponseEntity<Map<String, Object>> createDiscTest(@RequestBody Map<String, Object> body) {
        return ok(service.createDiscTest(body));
    }

    @PutMapping("/disc/tests/{id}")
    public ResponseEntity<Map<String, Object>> updateDiscTest(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        return ok(service.updateDiscTest(id, body));
    }

    @DeleteMapping("/disc/tests/{id}")
    public ResponseEntity<Map<String, Object>> deleteDiscTest(@PathVariable UUID id) {
        return ok(service.deleteDiscTest(id));
    }

    @GetMapping("/disc/tests/{testId}/questions")
    public ResponseEntity<Map<String, Object>> discQuestions(@PathVariable UUID testId) {
        return ok(service.getDiscQuestions(testId));
    }

    @PostMapping("/disc/tests/{testId}/questions")
    public ResponseEntity<Map<String, Object>> createDiscQuestion(@PathVariable UUID testId, @RequestBody Map<String, Object> body) {
        return ok(service.createDiscQuestion(testId, body));
    }

    @PostMapping("/disc/tests/{testId}/questions/bulk")
    public ResponseEntity<Map<String, Object>> importDiscQuestions(
            @PathVariable UUID testId,
            @RequestBody Map<String, Object> body
    ) {
        return ok(service.importDiscQuestions(testId, body));
    }

    @PutMapping("/disc/questions/{questionId}")
    public ResponseEntity<Map<String, Object>> updateDiscQuestion(@PathVariable UUID questionId, @RequestBody Map<String, Object> body) {
        return ok(service.updateDiscQuestion(questionId, body));
    }

    @DeleteMapping("/disc/questions/{questionId}")
    public ResponseEntity<Map<String, Object>> deleteDiscQuestion(@PathVariable UUID questionId) {
        return ok(service.deleteDiscQuestion(questionId));
    }

    @GetMapping("/admission-plans")
    public ResponseEntity<Map<String, Object>> admissionPlans(
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ok(service.getAdmissionPlans(keyword, page, size));
    }

    @PostMapping("/admission-plans")
    public ResponseEntity<Map<String, Object>> createAdmissionPlan(@RequestBody Map<String, Object> body) {
        return ok(service.createAdmissionPlan(body));
    }

    @PutMapping("/admission-plans/{id}")
    public ResponseEntity<Map<String, Object>> updateAdmissionPlan(
            @PathVariable UUID id,
            @RequestBody Map<String, Object> body
    ) {
        return ok(service.updateAdmissionPlan(id, body));
    }

    @DeleteMapping("/admission-plans/{id}")
    public ResponseEntity<Map<String, Object>> deleteAdmissionPlan(@PathVariable UUID id) {
        return ok(service.deleteAdmissionPlan(id));
    }
}
