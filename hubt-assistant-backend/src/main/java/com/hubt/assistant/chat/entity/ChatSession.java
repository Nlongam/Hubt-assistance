package com.hubt.assistant.chat.entity;
import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.UUID;
@Entity @Table(name="chat_sessions",schema="hubt")
public class ChatSession {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @Column(name="user_id",nullable=false) private UUID userId;
 @Column(nullable=false,length=200) private String title="Cuộc trò chuyện mới";
 @Column(nullable=false,length=30) private String status="ACTIVE";
 @Column(name="created_at",nullable=false) private OffsetDateTime createdAt;
 @Column(name="updated_at",nullable=false) private OffsetDateTime updatedAt;
 @PrePersist void create(){createdAt=updatedAt=OffsetDateTime.now();}
 @PreUpdate void update(){updatedAt=OffsetDateTime.now();}
 public UUID getId(){return id;} public UUID getUserId(){return userId;} public void setUserId(UUID v){userId=v;}
 public String getTitle(){return title;} public void setTitle(String v){title=v;} public String getStatus(){return status;}
 public void setStatus(String v){status=v;} public OffsetDateTime getCreatedAt(){return createdAt;} public OffsetDateTime getUpdatedAt(){return updatedAt;}
}
