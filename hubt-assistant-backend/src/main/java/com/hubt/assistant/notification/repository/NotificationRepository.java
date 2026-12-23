package com.hubt.assistant.notification.repository;
import com.hubt.assistant.notification.entity.Notification; import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
public interface NotificationRepository extends JpaRepository<Notification,UUID>{
 List<Notification> findByUserIdOrderByCreatedAtDesc(UUID uid); long countByUserIdAndReadFalse(UUID uid); Optional<Notification> findByIdAndUserId(UUID id,UUID uid);
}
