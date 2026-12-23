package com.hubt.assistant.notification.entity;
import jakarta.persistence.*; import java.time.OffsetDateTime; import java.util.UUID;
@Entity @Table(name="notifications",schema="hubt")
public class Notification{
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id; @Column(name="user_id",nullable=false) private UUID userId;
 @Column(nullable=false,length=50) private String type; @Column(nullable=false,length=200) private String title; @Column(nullable=false,columnDefinition="text") private String message;
 @Column(name="is_read",nullable=false) private boolean read=false; @Column(name="created_at",nullable=false) private OffsetDateTime createdAt; @PrePersist void create(){createdAt=OffsetDateTime.now();}
 public UUID getId(){return id;} public UUID getUserId(){return userId;} public void setUserId(UUID v){userId=v;} public String getType(){return type;} public void setType(String v){type=v;}
 public String getTitle(){return title;} public void setTitle(String v){title=v;} public String getMessage(){return message;} public void setMessage(String v){message=v;}
 public boolean isRead(){return read;} public void setRead(boolean v){read=v;} public OffsetDateTime getCreatedAt(){return createdAt;}
}
