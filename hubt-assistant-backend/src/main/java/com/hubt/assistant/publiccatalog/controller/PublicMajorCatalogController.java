package com.hubt.assistant.publiccatalog.controller;

import com.hubt.assistant.publiccatalog.service.PublicMajorCatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public/catalog/majors")
public class PublicMajorCatalogController {

    private final PublicMajorCatalogService service;

    public PublicMajorCatalogController(
            PublicMajorCatalogService service
    ) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list(
            @RequestParam(defaultValue = "") String keyword
    ) {
        return ok(service.list(keyword));
    }

    @GetMapping("/{majorId}")
    public ResponseEntity<Map<String, Object>> detail(
            @PathVariable UUID majorId,
            @RequestParam(required = false) UUID admissionYearId
    ) {
        return ok(
                service.detail(
                        majorId,
                        admissionYearId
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
