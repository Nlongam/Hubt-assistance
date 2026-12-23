package com.hubt.assistant.admin.majorhome.controller;

import com.hubt.assistant.admin.majorhome.service.MajorHomeDisplayService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping(
        "/api/v1/admin/management/major-home-display"
)
public class MajorHomeDisplayController {

    private final MajorHomeDisplayService service;

    public MajorHomeDisplayController(
            MajorHomeDisplayService service
    ) {
        this.service = service;
    }

    @GetMapping("/{majorId}")
    public ResponseEntity<Map<String, Object>> get(
            @PathVariable UUID majorId
    ) {
        return ok(service.get(majorId));
    }

    @PutMapping("/{majorId}")
    public ResponseEntity<Map<String, Object>> update(
            @PathVariable UUID majorId,
            @RequestBody Map<String, Object> body
    ) {
        return ok(service.update(majorId, body));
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
