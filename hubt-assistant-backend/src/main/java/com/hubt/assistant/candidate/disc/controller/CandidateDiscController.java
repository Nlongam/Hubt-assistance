package com.hubt.assistant.candidate.disc.controller;

import com.hubt.assistant.candidate.disc.dto.DiscAnswerRequest;
import com.hubt.assistant.candidate.disc.service.CandidateDiscService;
import com.hubt.assistant.common.security.CurrentUserResolver;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/candidate/disc")
public class CandidateDiscController {
    private final CandidateDiscService service;
    private final CurrentUserResolver currentUser;

    public CandidateDiscController(CandidateDiscService service, CurrentUserResolver currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    private ResponseEntity<Map<String, Object>> ok(Object data) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", true);
        body.put("data", data);
        body.put("timestamp", OffsetDateTime.now());
        return ResponseEntity.ok(body);
    }

    @GetMapping("/active")
    public ResponseEntity<Map<String, Object>> active() { return ok(service.activeTest()); }

    @GetMapping("/result/latest")
    public ResponseEntity<Map<String, Object>> latest(Authentication auth) {
        return ok(service.latestResult(currentUser.requireUserId(auth)));
    }

    @PostMapping("/attempts")
    public ResponseEntity<Map<String, Object>> start(Authentication auth) {
        return ok(service.start(currentUser.requireUserId(auth)));
    }

    @PutMapping("/attempts/{attemptId}/answers")
    public ResponseEntity<Map<String, Object>> answer(@PathVariable UUID attemptId,
                                                       @Valid @RequestBody DiscAnswerRequest request,
                                                       Authentication auth) {
        return ok(service.answer(attemptId, currentUser.requireUserId(auth), request.questionId(), request.choiceId()));
    }

    @PostMapping("/attempts/{attemptId}/submit")
    public ResponseEntity<Map<String, Object>> submit(@PathVariable UUID attemptId, Authentication auth) {
        return ok(service.submit(attemptId, currentUser.requireUserId(auth)));
    }
}
