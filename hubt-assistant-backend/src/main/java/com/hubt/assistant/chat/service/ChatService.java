package com.hubt.assistant.chat.service;

import com.hubt.assistant.chat.ai.AiGateway;
import com.hubt.assistant.chat.entity.ChatMessage;
import com.hubt.assistant.chat.entity.ChatSession;
import com.hubt.assistant.chat.repository.ChatMessageRepository;
import com.hubt.assistant.chat.repository.ChatSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class ChatService {

    private final ChatSessionRepository sessions;
    private final ChatMessageRepository messages;
    private final ChatContextService context;
    private final AiGateway ai;
    // Explicit opt-in for authorized deployments only. Never expose this flag to clients.
    @Value("${ai.share-candidate-profile:false}")
    private boolean shareCandidateProfile;

    public ChatService(
            ChatSessionRepository sessions,
            ChatMessageRepository messages,
            ChatContextService context,
            AiGateway ai
    ) {
        this.sessions = sessions;
        this.messages = messages;
        this.context = context;
        this.ai = ai;
    }

    public List<ChatSession> sessions(UUID userId) {
        return sessions.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    @Transactional
    public ChatSession create(UUID userId) {
        ChatSession session = new ChatSession();
        session.setUserId(userId);
        return sessions.save(session);
    }

    public List<ChatMessage> messages(
            UUID sessionId,
            UUID userId
    ) {
        owned(sessionId, userId);

        return messages.findBySessionIdOrderByCreatedAtAsc(
                sessionId
        );
    }

    @Transactional
    public ChatMessage send(
            UUID sessionId,
            UUID userId,
            String text
    ) {
        String cleanText = text == null ? "" : text.trim();

        if (cleanText.isBlank()) {
            throw new IllegalArgumentException(
                    "Nội dung tin nhắn không được để trống."
            );
        }

        ChatSession session = owned(sessionId, userId);

        List<ChatMessage> previous =
                messages.findBySessionIdOrderByCreatedAtAsc(
                        sessionId
                );

        ChatMessage userMessage = new ChatMessage();
        userMessage.setSessionId(sessionId);
        userMessage.setRole("USER");
        userMessage.setContent(cleanText);
        messages.save(userMessage);

        String runtimeContext =
                (shareCandidateProfile ? context.build(userId) : "Hồ sơ cá nhân không được gửi tự động tới nhà cung cấp AI.\n") +
                buildRecentHistory(previous);

        String generated =
                ai.generate(runtimeContext, cleanText);

        ChatMessage assistantMessage = new ChatMessage();
        assistantMessage.setSessionId(sessionId);
        assistantMessage.setRole("ASSISTANT");
        assistantMessage.setContent(generated);
        messages.save(assistantMessage);

        if ("Cuộc trò chuyện mới".equals(session.getTitle())) {
            String title = cleanText.length() > 80
                    ? cleanText.substring(0, 80)
                    : cleanText;

            session.setTitle(title);
            sessions.save(session);
        }

        return assistantMessage;
    }

    private String buildRecentHistory(
            List<ChatMessage> history
    ) {
        if (history == null || history.isEmpty()) {
            return "";
        }

        int from = Math.max(0, history.size() - 12);
        StringBuilder out =
                new StringBuilder(
                        "\nLịch sử hội thoại gần đây:\n"
                );

        for (int i = from; i < history.size(); i++) {
            ChatMessage message = history.get(i);

            if (message.getContent() == null ||
                    ("ASSISTANT".equalsIgnoreCase(message.getRole()) &&
                    message.getContent().startsWith("Hiện backend đang ở chế độ dữ liệu trực tiếp"))) continue;
            out.append(
                    "USER".equalsIgnoreCase(message.getRole())
                            ? "Người dùng: "
                            : "HUBT Assistant: "
            );

            out.append(message.getContent(), 0, Math.min(4000, message.getContent().length()))
                    .append('\n');
        }

        return out.toString();
    }

    private ChatSession owned(
            UUID sessionId,
            UUID userId
    ) {
        return sessions
                .findByIdAndUserId(sessionId, userId)
                .orElseThrow(
                        () -> new IllegalArgumentException(
                                "Không tìm thấy phiên chat."
                        )
                );
    }
}
