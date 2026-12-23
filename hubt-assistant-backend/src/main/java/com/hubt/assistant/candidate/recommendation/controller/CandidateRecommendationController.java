package com.hubt.assistant.candidate.recommendation.controller;

import com.hubt.assistant.candidate.recommendation.service.CandidateRecommendationService;
import com.hubt.assistant.common.security.CurrentUserResolver;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.OffsetDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1/candidate/recommendations")
public class CandidateRecommendationController {
    private final CandidateRecommendationService service;
    private final CurrentUserResolver user;
    public CandidateRecommendationController(CandidateRecommendationService service, CurrentUserResolver user){this.service=service;this.user=user;}
    private ResponseEntity<?> ok(Object data){Map<String,Object>b=new LinkedHashMap<>();b.put("success",true);b.put("data",data);b.put("timestamp", OffsetDateTime.now());return ResponseEntity.ok(b);}
    @GetMapping("/latest") public ResponseEntity<?> latest(Authentication a){return ok(service.latest(user.requireUserId(a)));}
    @PostMapping("/generate") public ResponseEntity<?> generate(Authentication a){return ok(service.generate(user.requireUserId(a)));}
}
