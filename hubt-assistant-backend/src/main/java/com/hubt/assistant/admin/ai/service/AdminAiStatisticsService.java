package com.hubt.assistant.admin.ai.service;

import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminAiStatisticsService {

    private final JdbcTemplate jdbc;
    private final Environment environment;

    public AdminAiStatisticsService(JdbcTemplate jdbc, Environment environment) {
        this.jdbc = jdbc;
        this.environment = environment;
    }

    public Map<String, Object> usage() {
        Map<String, Object> data = new LinkedHashMap<>();

        String openAiKey = config("OPENAI_API_KEY", "ai.openai.api-key");
        String openRouterKey = config("OPENROUTER_API_KEY", "ai.openrouter.api-key");
        String tinyFishKey = config("TINYFISH_API_KEY", "ai.tinyfish.api-key");
        String preferred = config("AI_PROVIDER", "ai.provider").toLowerCase();

        String provider;
        String model;
        boolean configured;

        if ("tinyfish".equals(preferred) && !tinyFishKey.isBlank()) {
            provider = "TinyFish";
            configured = true;
            model = "Mako Web Agent";
        } else if (("openai".equals(preferred) || preferred.isBlank()) && !openAiKey.isBlank()) {
            provider = "OpenAI";
            configured = true;
            model = config("OPENAI_MODEL", "ai.openai.model");
            if (model.isBlank()) model = "gpt-5.6-luna";
        } else if (!openRouterKey.isBlank()) {
            provider = "OpenRouter";
            configured = true;
            model = config("OPENROUTER_MODEL", "ai.openrouter.model");
            if (model.isBlank()) model = "openrouter/free";
        } else if (!tinyFishKey.isBlank()) {
            provider = "TinyFish";
            configured = true;
            model = "Mako Web Agent";
        } else {
            provider = "Fallback";
            configured = false;
            model = "Fallback";
        }

        data.put("provider", provider);
        data.put("configured", configured);
        data.put("model", model);
        data.put("totalSessions", count("SELECT COUNT(*) FROM hubt.chat_sessions"));
        data.put("activeSessions", count("SELECT COUNT(*) FROM hubt.chat_sessions WHERE status = 'ACTIVE'"));
        data.put("todaySessions", count("SELECT COUNT(*) FROM hubt.chat_sessions WHERE created_at >= date_trunc('day', NOW())"));
        data.put("totalMessages", count("SELECT COUNT(*) FROM hubt.chat_messages"));
        data.put("userMessages", count("SELECT COUNT(*) FROM hubt.chat_messages WHERE role = 'USER'"));
        data.put("assistantMessages", count("SELECT COUNT(*) FROM hubt.chat_messages WHERE role = 'ASSISTANT'"));
        data.put("averageLatencyMs", null);
        return data;
    }

    public Map<String, Object> sessions(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        long total = count("SELECT COUNT(*) FROM hubt.chat_sessions");

        List<Map<String, Object>> items = jdbc.queryForList("""
                SELECT cs.id,
                       cs.user_id AS "userId",
                       cs.title,
                       cs.status,
                       cs.created_at AS "createdAt",
                       cs.updated_at AS "updatedAt",
                       u.full_name AS "userName",
                       u.email::text AS "userEmail",
                       COUNT(cm.id) AS "messageCount"
                FROM hubt.chat_sessions cs
                LEFT JOIN hubt.users u ON u.id = cs.user_id
                LEFT JOIN hubt.chat_messages cm ON cm.session_id = cs.id
                GROUP BY cs.id, cs.user_id, cs.title, cs.status,
                         cs.created_at, cs.updated_at, u.full_name, u.email
                ORDER BY cs.updated_at DESC
                LIMIT ? OFFSET ?
                """, safeSize, safePage * safeSize);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("content", items);
        data.put("number", safePage);
        data.put("size", safeSize);
        data.put("totalElements", total);
        data.put("totalPages", total == 0 ? 1 : (int) Math.ceil(total / (double) safeSize));
        return data;
    }

    private long count(String sql) {
        try {
            Long value = jdbc.queryForObject(sql, Long.class);
            return value == null ? 0L : value;
        } catch (Exception ignored) {
            return 0L;
        }
    }

    private String config(String envKey, String propertyKey) {
        String envValue = System.getenv(envKey);
        if (envValue != null && !envValue.isBlank()) return envValue.trim();
        String propValue = environment.getProperty(propertyKey, "");
        return propValue == null ? "" : propValue.trim();
    }
}
