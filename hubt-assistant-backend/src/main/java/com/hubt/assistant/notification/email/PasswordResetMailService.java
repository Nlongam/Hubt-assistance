package com.hubt.assistant.notification.email;

import com.hubt.assistant.common.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetMailService {
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String senderEmail;
    @Value("${spring.mail.host:}")
    private String smtpHost;
    @Value("${app.auth.password-reset-otp-expiration:300000}")
    private long otpExpiration;

    public void checkConfiguration() {
        if (senderEmail == null || senderEmail.isBlank() || smtpHost == null || smtpHost.isBlank()) {
            log.warn("Password reset mail configuration is missing SPRING_MAIL_HOST or SPRING_MAIL_USERNAME.");
            throw unavailable();
        }
    }

    public void sendPasswordResetOtp(String recipientEmail, String otp) {
        checkConfiguration();
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(senderEmail);
        message.setTo(recipientEmail);
        message.setSubject("HUBT Assistant - Mã xác thực đặt lại mật khẩu");
        message.setText("""
                Xin chào,

                Bạn vừa yêu cầu đặt lại mật khẩu trên HUBT Assistant.

                Mã xác thực: %s

                Mã có hiệu lực trong %d phút. Không chia sẻ mã với bất kỳ ai.
                Nếu không phải bạn thực hiện yêu cầu, hãy bỏ qua email này.

                Trân trọng,
                HUBT Assistant
                """.formatted(otp, Math.max(1, otpExpiration / 60000)));
        try {
            mailSender.send(message);
            log.info("Password reset mail submitted to SMTP.");
        } catch (MailException ex) {
            // Do not log OTP, recipient, SMTP password or raw SMTP message.
            log.error("Password reset SMTP failure: {}. Check mail host, authentication, network and TLS.", ex.getClass().getSimpleName());
            throw unavailable();
        }
    }

    private static BusinessException unavailable() {
        return new BusinessException("MAIL_UNAVAILABLE",
                "Dịch vụ gửi email chưa sẵn sàng. Vui lòng thử lại sau hoặc liên hệ quản trị viên.");
    }
}
