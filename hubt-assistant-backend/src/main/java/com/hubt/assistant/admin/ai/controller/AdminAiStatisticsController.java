package com.hubt.assistant.admin.ai.controller;

import com.hubt.assistant.admin.ai.service.AdminAiStatisticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/statistics")
public class AdminAiStatisticsController {

    private final AdminAiStatisticsService service;

    public AdminAiStatisticsController(
            AdminAiStatisticsService service
    ) {
        this.service = service;
    }

    @GetMapping("/ai-usage")
    public ResponseEntity<Map<String, Object>> usage() {
        return ok(service.usage());
    }

    @GetMapping("/ai-sessions")
    public ResponseEntity<Map<String, Object>> sessions(
            @RequestParam(
                    defaultValue = "0"
            ) int page,
            @RequestParam(
                    defaultValue = "20"
            ) int size
    ) {
        return ok(
                service.sessions(
                        page,
                        size
                )
        );
    }

    private ResponseEntity<Map<String, Object>> ok(
            Object data
    ) {
        Map<String, Object> body =
                new LinkedHashMap<>();

        body.put("success", true);
        body.put("data", data);
        body.put(
                "timestamp",
                OffsetDateTime.now()
        );

        return ResponseEntity.ok(body);
    }
}
