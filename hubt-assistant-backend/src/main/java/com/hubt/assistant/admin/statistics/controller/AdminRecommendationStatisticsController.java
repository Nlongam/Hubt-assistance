package com.hubt.assistant.admin.statistics.controller;

import com.hubt.assistant.admin.statistics.service.AdminRecommendationStatisticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/statistics")
public class AdminRecommendationStatisticsController {

    private final AdminRecommendationStatisticsService service;

    public AdminRecommendationStatisticsController(
            AdminRecommendationStatisticsService service
    ) {
        this.service = service;
    }

    @GetMapping("/recommendations")
    public ResponseEntity<Map<String, Object>> recommendations() {

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("data", service.getRecommendationStatistics());
        response.put("timestamp", OffsetDateTime.now());

        return ResponseEntity.ok(response);
    }
}
