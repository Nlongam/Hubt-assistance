package com.hubt.assistant.chat.controller;

import com.hubt.assistant.chat.dto.SendMessageRequest;
import com.hubt.assistant.chat.service.ChatService;
import com.hubt.assistant.common.security.CurrentUserResolver;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/v1/chat")
public class ChatController {
    private final ChatService service;
    private final CurrentUserResolver user;

    public ChatController(ChatService s, CurrentUserResolver u) {
        service = s;
        user = u;
    }

    @PostMapping("/sessions")
    public ResponseEntity<?> create(Authentication a) {
        return ResponseEntity.ok(Map.of("success", true, "data", service.create(user.requireUserId(a))));
    }

    @GetMapping("/sessions")
    public ResponseEntity<?> sessions(Authentication a) {
        return ResponseEntity.ok(Map.of("success", true, "data", service.sessions(user.requireUserId(a))));
    }

    @GetMapping("/sessions/{id}/messages")
    public ResponseEntity<?> messages(@PathVariable UUID id, Authentication a) {
        return ResponseEntity.ok(Map.of("success", true, "data", service.messages(id, user.requireUserId(a))));
    }

    @GetMapping("/context-status")
    public ResponseEntity<?> contextStatus(Authentication a) {
        return ResponseEntity.ok(Map.of("success", true, "data", service.contextStatus(user.requireUserId(a))));
    }

    @PostMapping("/sessions/{id}/messages")
    public ResponseEntity<?> send(@PathVariable UUID id, @Valid @RequestBody SendMessageRequest r, Authentication a) {
        return ResponseEntity.ok(Map.of("success", true, "data", service.send(id, user.requireUserId(a), r.message(), r.usePersonalContext())));
    }
}
