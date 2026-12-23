package com.hubt.assistant.chat.ai;
import org.springframework.stereotype.Component;
@Component public class FallbackAiGateway implements AiGateway{
 public String generate(String c,String m){return "HUBT Assistant đã nhận câu hỏi: "+m+". Hãy cấu hình AI provider để sinh câu trả lời thông minh.";}
}
