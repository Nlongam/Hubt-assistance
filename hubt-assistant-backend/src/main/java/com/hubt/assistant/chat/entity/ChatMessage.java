package com.hubt.assistant.chat.entity;
import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.UUID;
@Entity @Table(name="chat_messages",schema="hubt")
public class ChatMessage {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @Column(name="session_id",nullable=false) private UUID sessionId;
 @Column(nullable=false,length=20) private String role;
 @Column(nullable=false,columnDefinition="text") private String content;
 @Column(name="created_at",nullable=false) private OffsetDateTime createdAt;
 @PrePersist void create(){createdAt=OffsetDateTime.now();}
 public UUID getId(){return id;} public UUID getSessionId(){return sessionId;} public void setSessionId(UUID v){sessionId=v;}
 public String getRole(){return role;} public void setRole(String v){role=v;} public String getContent(){return content;}
 public void setContent(String v){content=v;} public OffsetDateTime getCreatedAt(){return createdAt;}
}
