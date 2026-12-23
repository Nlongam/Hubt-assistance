package com.hubt.assistant.chat.repository;
import com.hubt.assistant.chat.entity.ChatSession; import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface ChatSessionRepository extends JpaRepository<ChatSession,UUID>{
 List<ChatSession> findByUserIdOrderByUpdatedAtDesc(UUID userId);
 Optional<ChatSession> findByIdAndUserId(UUID id,UUID userId);
}
