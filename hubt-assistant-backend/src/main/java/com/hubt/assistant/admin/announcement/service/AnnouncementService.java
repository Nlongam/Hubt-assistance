package com.hubt.assistant.admin.announcement.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.OffsetDateTime;
import java.util.*;

@Service
public class AnnouncementService {

    private static final Set<String> TYPES =
            Set.of(
                    "INFORMATION",
                    "ADMISSION",
                    "EVENT",
                    "WARNING",
                    "SYSTEM"
            );

    private final JdbcTemplate jdbc;

    public AnnouncementService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> adminList() {
        return jdbc.queryForList("""
                SELECT
                    id,
                    title,
                    message,
                    type,
                    badge_text AS "badgeText",
                    start_at AS "startAt",
                    end_at AS "endAt",
                    active,
                    priority,
                    button_label AS "buttonLabel",
                    button_url AS "buttonUrl",
                    image_url AS "imageUrl",
                    created_at AS "createdAt",
                    updated_at AS "updatedAt",

                    CASE
                        WHEN active = FALSE THEN 'PAUSED'
                        WHEN NOW() < start_at THEN 'UPCOMING'
                        WHEN NOW() >= end_at THEN 'EXPIRED'
                        ELSE 'LIVE'
                    END AS "scheduleStatus"

                FROM hubt.public_announcements
                ORDER BY
                    CASE
                        WHEN active = TRUE
                         AND NOW() >= start_at
                         AND NOW() < end_at
                            THEN 0
                        WHEN active = TRUE
                         AND NOW() < start_at
                            THEN 1
                        ELSE 2
                    END,
                    priority DESC,
                    start_at DESC
                """);
    }

    public List<Map<String, Object>> activePublic() {
        return jdbc.queryForList("""
                SELECT
                    id,
                    title,
                    message,
                    type,
                    badge_text AS "badgeText",
                    start_at AS "startAt",
                    end_at AS "endAt",
                    priority,
                    button_label AS "buttonLabel",
                    button_url AS "buttonUrl",
                    image_url AS "imageUrl"
                FROM hubt.public_announcements
                WHERE active = TRUE
                  AND NOW() >= start_at
                  AND NOW() < end_at
                ORDER BY
                    priority DESC,
                    start_at DESC
                LIMIT 5
                """);
    }

    public Map<String, Object> stats() {
        Map<String, Object> data =
                new LinkedHashMap<>();

        data.put(
                "total",
                count("""
                        SELECT COUNT(*)
                        FROM hubt.public_announcements
                        """)
        );

        data.put(
                "live",
                count("""
                        SELECT COUNT(*)
                        FROM hubt.public_announcements
                        WHERE active = TRUE
                          AND NOW() >= start_at
                          AND NOW() < end_at
                        """)
        );

        data.put(
                "upcoming",
                count("""
                        SELECT COUNT(*)
                        FROM hubt.public_announcements
                        WHERE active = TRUE
                          AND NOW() < start_at
                        """)
        );

        data.put(
                "expired",
                count("""
                        SELECT COUNT(*)
                        FROM hubt.public_announcements
                        WHERE NOW() >= end_at
                        """)
        );

        return data;
    }

    @Transactional
    public Map<String, Object> create(
            Map<String, Object> body
    ) {
        Payload p = payload(body, null);

        UUID id = jdbc.queryForObject("""
                INSERT INTO hubt.public_announcements (
                    title,
                    message,
                    type,
                    badge_text,
                    start_at,
                    end_at,
                    active,
                    priority,
                    button_label,
                    button_url,
                    image_url,
                    updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
                RETURNING id
                """,
                UUID.class,
                p.title,
                p.message,
                p.type,
                p.badgeText,
                Timestamp.from(
                        p.startAt.toInstant()
                ),
                Timestamp.from(
                        p.endAt.toInstant()
                ),
                p.active,
                p.priority,
                p.buttonLabel,
                p.buttonUrl,
                p.imageUrl
        );

        return get(id);
    }

    @Transactional
    public Map<String, Object> update(
            UUID id,
            Map<String, Object> body
    ) {
        Map<String, Object> current = get(id);
        Payload p = payload(body, current);

        int updated = jdbc.update("""
                UPDATE hubt.public_announcements
                SET title = ?,
                    message = ?,
                    type = ?,
                    badge_text = ?,
                    start_at = ?,
                    end_at = ?,
                    active = ?,
                    priority = ?,
                    button_label = ?,
                    button_url = ?,
                    image_url = ?,
                    updated_at = NOW()
                WHERE id = ?
                """,
                p.title,
                p.message,
                p.type,
                p.badgeText,
                Timestamp.from(
                        p.startAt.toInstant()
                ),
                Timestamp.from(
                        p.endAt.toInstant()
                ),
                p.active,
                p.priority,
                p.buttonLabel,
                p.buttonUrl,
                p.imageUrl,
                id
        );

        if (updated == 0) {
            throw new IllegalArgumentException(
                    "Không tìm thấy thông báo."
            );
        }

        return get(id);
    }

    @Transactional
    public void delete(UUID id) {
        int deleted = jdbc.update("""
                DELETE FROM hubt.public_announcements
                WHERE id = ?
                """,
                id
        );

        if (deleted == 0) {
            throw new IllegalArgumentException(
                    "Không tìm thấy thông báo."
            );
        }
    }

    @Transactional
    public Map<String, Object> toggle(UUID id) {
        int updated = jdbc.update("""
                UPDATE hubt.public_announcements
                SET active = NOT active,
                    updated_at = NOW()
                WHERE id = ?
                """,
                id
        );

        if (updated == 0) {
            throw new IllegalArgumentException(
                    "Không tìm thấy thông báo."
            );
        }

        return get(id);
    }

    public Map<String, Object> get(UUID id) {
        List<Map<String, Object>> rows =
                jdbc.queryForList("""
                        SELECT
                            id,
                            title,
                            message,
                            type,
                            badge_text AS "badgeText",
                            start_at AS "startAt",
                            end_at AS "endAt",
                            active,
                            priority,
                            button_label AS "buttonLabel",
                            button_url AS "buttonUrl",
                            image_url AS "imageUrl",
                            created_at AS "createdAt",
                            updated_at AS "updatedAt",
                            CASE
                                WHEN active = FALSE
                                    THEN 'PAUSED'
                                WHEN NOW() < start_at
                                    THEN 'UPCOMING'
                                WHEN NOW() >= end_at
                                    THEN 'EXPIRED'
                                ELSE 'LIVE'
                            END AS "scheduleStatus"
                        FROM hubt.public_announcements
                        WHERE id = ?
                        LIMIT 1
                        """,
                        id
                );

        if (rows.isEmpty()) {
            throw new IllegalArgumentException(
                    "Không tìm thấy thông báo."
            );
        }

        return rows.get(0);
    }

    private long count(String sql) {
        Long value =
                jdbc.queryForObject(
                        sql,
                        Long.class
                );

        return value == null
                ? 0L
                : value;
    }

    private Payload payload(
            Map<String, Object> body,
            Map<String, Object> current
    ) {
        String title = requiredText(
                value(body, current, "title"),
                "Tiêu đề"
        );

        String message = requiredText(
                value(body, current, "message"),
                "Nội dung"
        );

        String type = text(
                value(body, current, "type")
        );

        if (type == null || type.isBlank()) {
            type = "INFORMATION";
        }

        type = type
                .trim()
                .toUpperCase(Locale.ROOT);

        if (!TYPES.contains(type)) {
            throw new IllegalArgumentException(
                    "Loại thông báo không hợp lệ."
            );
        }

        OffsetDateTime startAt =
                time(
                        value(
                                body,
                                current,
                                "startAt"
                        ),
                        "Thời gian bắt đầu"
                );

        OffsetDateTime endAt =
                time(
                        value(
                                body,
                                current,
                                "endAt"
                        ),
                        "Thời gian kết thúc"
                );

        if (!endAt.isAfter(startAt)) {
            throw new IllegalArgumentException(
                    "Thời gian kết thúc phải sau thời gian bắt đầu."
            );
        }

        boolean active = bool(
                value(
                        body,
                        current,
                        "active"
                ),
                true
        );

        int priority = integer(
                value(
                        body,
                        current,
                        "priority"
                ),
                50
        );

        if (priority < 0 || priority > 100) {
            throw new IllegalArgumentException(
                    "Priority phải từ 0 đến 100."
            );
        }

        return new Payload(
                title,
                message,
                type,
                nullableText(
                        value(
                                body,
                                current,
                                "badgeText"
                        )
                ),
                startAt,
                endAt,
                active,
                priority,
                nullableText(
                        value(
                                body,
                                current,
                                "buttonLabel"
                        )
                ),
                nullableText(
                        value(
                                body,
                                current,
                                "buttonUrl"
                        )
                ),
                nullableText(
                        value(
                                body,
                                current,
                                "imageUrl"
                        )
                )
        );
    }

    private Object value(
            Map<String, Object> body,
            Map<String, Object> current,
            String key
    ) {
        if (body.containsKey(key)) {
            return body.get(key);
        }

        return current == null
                ? null
                : current.get(key);
    }

    private String requiredText(
            Object value,
            String field
    ) {
        String result = nullableText(value);

        if (result == null) {
            throw new IllegalArgumentException(
                    field + " không được để trống."
            );
        }

        return result;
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

    private String text(Object value) {
        return value == null
                ? null
                : String.valueOf(value);
    }

    private boolean bool(
            Object value,
            boolean fallback
    ) {
        if (value == null) {
            return fallback;
        }

        if (value instanceof Boolean b) {
            return b;
        }

        return Boolean.parseBoolean(
                String.valueOf(value)
        );
    }

    private int integer(
            Object value,
            int fallback
    ) {
        if (value == null) {
            return fallback;
        }

        if (value instanceof Number n) {
            return n.intValue();
        }

        try {
            return Integer.parseInt(
                    String.valueOf(value)
            );
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private OffsetDateTime time(
            Object value,
            String field
    ) {
        if (value == null) {
            throw new IllegalArgumentException(
                    field + " không được để trống."
            );
        }

        if (value instanceof OffsetDateTime odt) {
            return odt;
        }

        try {
            return OffsetDateTime.parse(
                    String.valueOf(value)
            );
        } catch (Exception ex) {
            throw new IllegalArgumentException(
                    field + " không đúng định dạng ISO-8601."
            );
        }
    }

    private record Payload(
            String title,
            String message,
            String type,
            String badgeText,
            OffsetDateTime startAt,
            OffsetDateTime endAt,
            boolean active,
            int priority,
            String buttonLabel,
            String buttonUrl,
            String imageUrl
    ) {}
}
