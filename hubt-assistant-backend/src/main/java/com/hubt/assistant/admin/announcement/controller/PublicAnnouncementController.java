package com.hubt.assistant.admin.announcement.controller;

import com.hubt.assistant.admin.announcement.service.AnnouncementService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/public/announcements")
public class PublicAnnouncementController {

    private final AnnouncementService service;

    public PublicAnnouncementController(
            AnnouncementService service
    ) {
        this.service = service;
    }

    @GetMapping("/active")
    public ResponseEntity<Map<String, Object>> active() {
        Map<String, Object> body =
                new LinkedHashMap<>();

        body.put("success", true);
        body.put(
                "data",
                service.activePublic()
        );
        body.put(
                "timestamp",
                OffsetDateTime.now()
        );

        return ResponseEntity.ok(body);
    }
}
