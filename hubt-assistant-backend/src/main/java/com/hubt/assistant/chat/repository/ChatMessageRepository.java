package com.hubt.assistant.chat.repository;
import com.hubt.assistant.chat.entity.ChatMessage; import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface ChatMessageRepository extends JpaRepository<ChatMessage,UUID>{List<ChatMessage> findBySessionIdOrderByCreatedAtAsc(UUID id);}
