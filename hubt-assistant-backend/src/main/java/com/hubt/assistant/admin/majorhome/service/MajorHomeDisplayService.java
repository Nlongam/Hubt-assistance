package com.hubt.assistant.admin.majorhome.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class MajorHomeDisplayService {

    private static final Set<String> ACCENTS =
            Set.of(
                    "green",
                    "gold",
                    "blue",
                    "rose",
                    "purple",
                    "cyan"
            );

    private final JdbcTemplate jdbc;

    public MajorHomeDisplayService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> get(UUID majorId) {
        Map<String, Object> major = requireMajor(majorId);

        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT
                    d.major_id AS "majorId",
                    d.featured,
                    d.display_order AS "displayOrder",
                    d.display_title AS "displayTitle",
                    d.short_description AS "shortDescription",
                    d.badge_text AS "badgeText",
                    d.accent_tone AS "accentTone",
                    d.image_url AS "imageUrl",
                    d.updated_at AS "updatedAt"
                FROM hubt.major_home_display d
                WHERE d.major_id = ?
                LIMIT 1
                """, majorId);

        if (!rows.isEmpty()) {
            Map<String, Object> result =
                    new LinkedHashMap<>(rows.get(0));

            result.put("majorCode", major.get("code"));
            result.put("majorName", major.get("name"));
            result.put("thumbnailUrl", major.get("thumbnailUrl"));

            return result;
        }

        Map<String, Object> defaults = new LinkedHashMap<>();

        defaults.put("majorId", majorId);
        defaults.put("majorCode", major.get("code"));
        defaults.put("majorName", major.get("name"));
        defaults.put("thumbnailUrl", major.get("thumbnailUrl"));

        defaults.put("featured", true);
        defaults.put("displayOrder", 100);
        defaults.put("displayTitle", major.get("name"));
        defaults.put("shortDescription", "");
        defaults.put("badgeText", "");
        defaults.put("accentTone", "green");
        defaults.put("imageUrl", major.get("thumbnailUrl"));

        return defaults;
    }

    @Transactional
    public Map<String, Object> update(
            UUID majorId,
            Map<String, Object> body
    ) {
        Map<String, Object> current = get(majorId);

        boolean featured = booleanValue(
                body.getOrDefault(
                        "featured",
                        current.get("featured")
                ),
                true
        );

        int displayOrder = intValue(
                body.getOrDefault(
                        "displayOrder",
                        current.get("displayOrder")
                ),
                100
        );

        if (displayOrder < 0) {
            throw new IllegalArgumentException(
                    "displayOrder phải >= 0."
            );
        }

        String accentTone = text(
                body.getOrDefault(
                        "accentTone",
                        current.get("accentTone")
                )
        );

        if (accentTone == null || accentTone.isBlank()) {
            accentTone = "green";
        }

        accentTone =
                accentTone.trim().toLowerCase(Locale.ROOT);

        if (!ACCENTS.contains(accentTone)) {
            throw new IllegalArgumentException(
                    "accentTone chỉ nhận: " +
                    String.join(", ", ACCENTS)
            );
        }

        String displayTitle =
                nullableText(
                        body.containsKey("displayTitle")
                                ? body.get("displayTitle")
                                : current.get("displayTitle")
                );

        String shortDescription =
                nullableText(
                        body.containsKey("shortDescription")
                                ? body.get("shortDescription")
                                : current.get("shortDescription")
                );

        String badgeText =
                nullableText(
                        body.containsKey("badgeText")
                                ? body.get("badgeText")
                                : current.get("badgeText")
                );

        String imageUrl =
                nullableText(
                        body.containsKey("imageUrl")
                                ? body.get("imageUrl")
                                : current.get("imageUrl")
                );

        jdbc.update("""
                INSERT INTO hubt.major_home_display (
                    major_id,
                    featured,
                    display_order,
                    display_title,
                    short_description,
                    badge_text,
                    accent_tone,
                    image_url,
                    updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
                ON CONFLICT (major_id)
                DO UPDATE SET
                    featured = EXCLUDED.featured,
                    display_order = EXCLUDED.display_order,
                    display_title = EXCLUDED.display_title,
                    short_description = EXCLUDED.short_description,
                    badge_text = EXCLUDED.badge_text,
                    accent_tone = EXCLUDED.accent_tone,
                    image_url = EXCLUDED.image_url,
                    updated_at = NOW()
                """,
                majorId,
                featured,
                displayOrder,
                displayTitle,
                shortDescription,
                badgeText,
                accentTone,
                imageUrl
        );

        /*
         * Đồng bộ thumbnail_url của majors để các màn public khác
         * cũng dùng được ảnh do Admin chọn.
         */
        if (body.containsKey("imageUrl")) {
            jdbc.update("""
                    UPDATE hubt.majors
                    SET thumbnail_url = ?,
                        updated_at = NOW()
                    WHERE id = ?
                      AND deleted_at IS NULL
                    """,
                    imageUrl,
                    majorId
            );
        }

        return get(majorId);
    }

    private Map<String, Object> requireMajor(UUID id) {
        List<Map<String, Object>> rows =
                jdbc.queryForList("""
                        SELECT
                            id,
                            code,
                            name,
                            thumbnail_url AS "thumbnailUrl"
                        FROM hubt.majors
                        WHERE id = ?
                          AND deleted_at IS NULL
                        LIMIT 1
                        """, id);

        if (rows.isEmpty()) {
            throw new IllegalArgumentException(
                    "Không tìm thấy ngành học."
            );
        }

        return rows.get(0);
    }

    private String text(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private String nullableText(Object value) {
        String result = text(value);

        if (result == null) {
            return null;
        }

        result = result.trim();

        return result.isBlank()
                ? null
                : result;
    }

    private boolean booleanValue(
            Object value,
            boolean fallback
    ) {
        if (value == null) {
            return fallback;
        }

        if (value instanceof Boolean bool) {
            return bool;
        }

        return Boolean.parseBoolean(
                String.valueOf(value)
        );
    }

    private int intValue(
            Object value,
            int fallback
    ) {
        if (value == null) {
            return fallback;
        }

        if (value instanceof Number number) {
            return number.intValue();
        }

        try {
            return Integer.parseInt(
                    String.valueOf(value)
            );
        } catch (Exception ignored) {
            return fallback;
        }
    }
}
