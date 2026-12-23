package com.hubt.assistant.hardening.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/system")
public class SystemHealthController {

    private final JdbcTemplate jdbcTemplate;

    public SystemHealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/health-detail")
    public ResponseEntity<Map<String, Object>> healthDetail() {

        Map<String, Object> health = new LinkedHashMap<>();

        health.put("application", "UP");

        try {
            Integer result = jdbcTemplate.queryForObject(
                    "SELECT 1",
                    Integer.class
            );

            if (result != null && result == 1) {
                health.put("database", "UP");
            } else {
                health.put("database", "DOWN");
            }

        } catch (Exception e) {
            health.put("database", "DOWN");
            health.put("databaseError", e.getMessage());
        }

        health.put("timestamp", OffsetDateTime.now());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("data", health);

        return ResponseEntity.ok(response);
    }
}