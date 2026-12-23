package com.hubt.assistant.identity.auth.service;

import com.hubt.assistant.common.exception.BusinessException;
import com.hubt.assistant.identity.auth.dto.request.ResetPasswordRequest;
import com.hubt.assistant.identity.auth.dto.request.VerifyResetOtpRequest;
import com.hubt.assistant.identity.auth.dto.response.VerifyResetOtpResponse;
import com.hubt.assistant.identity.auth.entity.PasswordResetToken;
import com.hubt.assistant.identity.auth.repository.PasswordResetTokenRepository;
import com.hubt.assistant.identity.user.entity.User;
import com.hubt.assistant.identity.user.repository.UserRepository;
import com.hubt.assistant.notification.email.PasswordResetMailService;
import com.hubt.assistant.security.token.OtpGenerator;
import com.hubt.assistant.security.token.SecureTokenGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PasswordResetService {
    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final SecureTokenGenerator secureTokenGenerator;
    private final OtpGenerator otpGenerator;
    private final PasswordResetMailService mailService;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    @Value("${app.auth.password-reset-otp-expiration:300000}")
    private long otpExpiration;
    @Value("${app.auth.password-reset-session-expiration:600000}")
    private long resetSessionExpiration;
    @Value("${app.auth.password-reset-max-attempts:5}")
    private int maxAttempts;

    @Transactional
    public void requestReset(String requestEmail, String ipAddress) {
        mailService.checkConfiguration();
        // Serialize password-reset operations on this user to prevent parallel OTP issuance.
        userRepository.findResetUserByEmailForUpdate(normalize(requestEmail)).ifPresent(user -> {
            Instant now = Instant.now();
            // Return the same generic accepted response for an unknown or recently requested address.
            if (tokenRepository.findTopByUserIdOrderByCreatedAtDesc(user.getId())
                    .filter(t -> t.getCreatedAt().plusSeconds(60).isAfter(now)).isPresent()) return;
            tokenRepository.invalidateAllUnusedByUserId(user.getId(), now);
            String otp = otpGenerator.generateSixDigitOtp();
            PasswordResetToken token = new PasswordResetToken();
            token.setUser(user);
            token.setOtpHash(passwordEncoder.encode(otp));
            token.setExpiresAt(now.plusMillis(otpExpiration));
            token.setFailedAttempts(0);
            token.setCreatedAt(now);
            token.setCreatedIp(ipAddress == null ? null : ipAddress.substring(0, Math.min(64, ipAddress.length())));
            // Flush DB errors before sending. SMTP failure rolls back creation and invalidation.
            tokenRepository.saveAndFlush(token);
            mailService.sendPasswordResetOtp(user.getEmail(), otp);
        });
    }

    // A failed OTP must commit its attempt counter, not roll it back with the business error.
    @Transactional(noRollbackFor = BusinessException.class)
    public VerifyResetOtpResponse verifyOtp(VerifyResetOtpRequest request) {
        User user = userRepository.findResetUserByEmailForUpdate(normalize(request.email()))
                .orElseThrow(PasswordResetService::invalidOtp);
        PasswordResetToken token = tokenRepository.findTopByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
                .orElseThrow(PasswordResetService::invalidOtp);
        if (token.isUsed() || token.isVerified()) {
            throw new BusinessException("RESET_OTP_USED", "Mã OTP đã được sử dụng. Vui lòng yêu cầu mã mới.");
        }
        if (token.isOtpExpired()) {
            throw new BusinessException("RESET_OTP_EXPIRED", "Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.");
        }
        if (token.getFailedAttempts() >= maxAttempts) {
            throw new BusinessException("RESET_OTP_ATTEMPTS_EXCEEDED", "Bạn đã nhập sai mã quá nhiều lần. Hãy yêu cầu mã mới.");
        }
        // Old versions used SHA-256; require a fresh code rather than accepting legacy OTPs.
        String hash = token.getOtpHash();
        if (hash == null || !hash.startsWith("$2") || !passwordEncoder.matches(request.otp(), hash)) {
            token.setFailedAttempts(token.getFailedAttempts() + 1);
            tokenRepository.save(token);
            throw invalidOtp();
        }
        Instant now = Instant.now();
        String rawResetToken = secureTokenGenerator.generateToken();
        token.setVerifiedAt(now);
        token.setResetTokenHash(secureTokenGenerator.hashToken(rawResetToken));
        token.setResetTokenExpiresAt(now.plusMillis(resetSessionExpiration));
        tokenRepository.save(token);
        return new VerifyResetOtpResponse(rawResetToken, resetSessionExpiration / 1000);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BusinessException("PASSWORD_CONFIRMATION_MISMATCH", "Xác nhận mật khẩu không khớp");
        }
        if (request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BusinessException("PASSWORD_TOO_LONG", "Mật khẩu tối đa 72 byte.");
        }
        String hash = secureTokenGenerator.hashToken(request.token());
        // Resolve the owner without caching the token entity; acquire the same user lock first.
        UUID userId = tokenRepository.findResetUserId(hash).orElseThrow(PasswordResetService::invalidResetToken);
        User user = userRepository.findResetUserByIdForUpdate(userId).orElseThrow(PasswordResetService::invalidResetToken);
        PasswordResetToken token = tokenRepository.findByResetTokenHashAndUsedAtIsNull(hash)
                .orElseThrow(PasswordResetService::invalidResetToken);
        if (!token.isVerified() || token.isUsed() || token.isResetTokenExpired()) {
            throw new BusinessException("RESET_TOKEN_EXPIRED", "Phiên đặt lại mật khẩu đã hết hạn. Hãy yêu cầu mã mới.");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BusinessException("PASSWORD_NOT_CHANGED", "Mật khẩu mới phải khác mật khẩu hiện tại");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        token.setUsedAt(Instant.now());
        tokenRepository.save(token);
        refreshTokenService.revokeAllByUserId(user.getId());
    }

    private static String normalize(String email) { return email.trim().toLowerCase(Locale.ROOT); }
    private static BusinessException invalidOtp() { return new BusinessException("RESET_OTP_INVALID", "Mã OTP không chính xác hoặc không còn hiệu lực."); }
    private static BusinessException invalidResetToken() { return new BusinessException("INVALID_RESET_TOKEN", "Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn."); }
}
