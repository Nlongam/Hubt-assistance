package com.hubt.assistant.notification.controller;
import com.hubt.assistant.common.security.CurrentUserResolver; import com.hubt.assistant.notification.service.NotificationService;
import org.springframework.http.ResponseEntity; import org.springframework.security.core.Authentication; import org.springframework.web.bind.annotation.*; import java.util.*;
@RestController @RequestMapping("/api/v1/notifications")
public class NotificationController{
 private final NotificationService s; private final CurrentUserResolver u; public NotificationController(NotificationService s,CurrentUserResolver u){this.s=s;this.u=u;}
 @GetMapping public ResponseEntity<?> list(Authentication a){return ResponseEntity.ok(Map.of("success",true,"data",s.list(u.requireUserId(a))));}
 @GetMapping("/unread-count") public ResponseEntity<?> unread(Authentication a){return ResponseEntity.ok(Map.of("success",true,"data",Map.of("count",s.unread(u.requireUserId(a)))));}
 @PatchMapping("/{id}/read") public ResponseEntity<?> read(@PathVariable UUID id,Authentication a){return ResponseEntity.ok(Map.of("success",true,"data",s.read(id,u.requireUserId(a))));}
 @PatchMapping("/read-all") public ResponseEntity<?> all(Authentication a){s.readAll(u.requireUserId(a));return ResponseEntity.ok(Map.of("success",true,"message","Đã đánh dấu tất cả là đã đọc"));}
}
