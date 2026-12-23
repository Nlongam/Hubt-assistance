package com.hubt.assistant.notification.service;
import com.hubt.assistant.notification.entity.Notification; import com.hubt.assistant.notification.repository.NotificationRepository;
import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional; import java.util.*;
@Service public class NotificationService{
 private final NotificationRepository r; public NotificationService(NotificationRepository r){this.r=r;}
 public List<Notification> list(UUID u){return r.findByUserIdOrderByCreatedAtDesc(u);} public long unread(UUID u){return r.countByUserIdAndReadFalse(u);}
 @Transactional public Notification read(UUID id,UUID u){var n=r.findByIdAndUserId(id,u).orElseThrow(()->new IllegalArgumentException("Không tìm thấy thông báo"));n.setRead(true);return r.save(n);}
 @Transactional public void readAll(UUID u){for(var n:r.findByUserIdOrderByCreatedAtDesc(u)){if(!n.isRead()){n.setRead(true);r.save(n);}}}
}
