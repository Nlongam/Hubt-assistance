package com.hubt.assistant.chat.controller;

import com.hubt.assistant.common.security.CurrentUserResolver;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chat")
public class ChatHistoryController {

    private final JdbcTemplate jdbc;
    private final CurrentUserResolver currentUser;

    public ChatHistoryController(
            JdbcTemplate jdbc,
            CurrentUserResolver currentUser
    ) {
        this.jdbc = jdbc;
        this.currentUser = currentUser;
    }

    @GetMapping("/history")
    public ResponseEntity<?> history(Authentication authentication) {
        UUID userId = currentUser.requireUserId(authentication);

        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT id,
                       user_id AS "userId",
                       title,
                       status,
                       created_at AS "createdAt",
                       updated_at AS "updatedAt"
                FROM hubt.chat_sessions
                WHERE user_id = ?
                ORDER BY updated_at DESC, created_at DESC
                LIMIT 100
                """, userId);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", rows
        ));
    }
}
