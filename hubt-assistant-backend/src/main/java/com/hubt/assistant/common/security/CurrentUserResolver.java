package com.hubt.assistant.common.security;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import java.util.UUID;
@Component
public class CurrentUserResolver {
 private final JdbcTemplate jdbc;
 public CurrentUserResolver(JdbcTemplate jdbc){this.jdbc=jdbc;}
 public UUID requireUserId(Authentication a){
  if(a==null||!a.isAuthenticated()) throw new IllegalStateException("Người dùng chưa đăng nhập");
  if(a.getPrincipal() instanceof com.hubt.assistant.security.principal.CurrentUser u) return u.getId();
  String p=a.getName();
  try{return UUID.fromString(p);}catch(Exception ignored){}
  try{return jdbc.queryForObject("select id from hubt.users where email=? limit 1",UUID.class,p);}
  catch(Exception e){throw new IllegalStateException("Hãy chỉnh CurrentUserResolver theo principal JWT hiện tại");}
 }
}
