package com.hubt.assistant.admin.announcement.controller;

import com.hubt.assistant.admin.announcement.service.AnnouncementService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/announcements")
public class AdminAnnouncementController {

    private final AnnouncementService service;

    public AdminAnnouncementController(
            AnnouncementService service
    ) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list() {
        Map<String, Object> data =
                new LinkedHashMap<>();

        data.put(
                "stats",
                service.stats()
        );

        data.put(
                "items",
                service.adminList()
        );

        return ok(data);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(
            @RequestBody Map<String, Object> body
    ) {
        return ok(
                service.create(body)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> update(
            @PathVariable UUID id,
            @RequestBody Map<String, Object> body
    ) {
        return ok(
                service.update(
                        id,
                        body
                )
        );
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<Map<String, Object>> toggle(
            @PathVariable UUID id
    ) {
        return ok(
                service.toggle(id)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> delete(
            @PathVariable UUID id
    ) {
        service.delete(id);

        Map<String, Object> body =
                new LinkedHashMap<>();

        body.put("success", true);
        body.put(
                "message",
                "Đã xóa thông báo."
        );
        body.put(
                "timestamp",
                OffsetDateTime.now()
        );

        return ResponseEntity.ok(body);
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
