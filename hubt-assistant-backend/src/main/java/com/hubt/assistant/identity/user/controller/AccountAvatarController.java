package com.hubt.assistant.identity.user.controller;

import com.hubt.assistant.common.api.ApiResponse;
import com.hubt.assistant.identity.user.entity.User;
import com.hubt.assistant.identity.user.repository.UserRepository;
import com.hubt.assistant.security.principal.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.Base64;
import java.util.Iterator;

@RestController
@RequestMapping("/api/v1/account/avatar")
public class AccountAvatarController {
    private final UserRepository users;
    public AccountAvatarController(UserRepository users) { this.users = users; }
    public record AvatarState(String avatarUrl) {}
    public record ChibiChoice(Integer index) {}

    private User account(CurrentUser principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        return users.findById(principal.getId()).filter(u -> u.getDeletedAt() == null)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản."));
    }
    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<AvatarState> get(@AuthenticationPrincipal CurrentUser principal) {
        return ApiResponse.success("Ảnh đại diện", new AvatarState(account(principal).getAvatarUrl()));
    }
    @PutMapping("/chibi")
    @Transactional
    public ApiResponse<AvatarState> choose(@AuthenticationPrincipal CurrentUser principal, @RequestBody ChibiChoice choice) {
        if (choice == null || choice.index() == null || choice.index() < 0 || choice.index() >= 16)
            throw bad("Mẫu avatar không hợp lệ.");
        User user = account(principal);
        user.setAvatarUrl("chibi:" + choice.index());
        users.saveAndFlush(user);
        return ApiResponse.success("Đã lưu avatar", new AvatarState(user.getAvatarUrl()));
    }
    @DeleteMapping
    @Transactional
    public ApiResponse<AvatarState> reset(@AuthenticationPrincipal CurrentUser principal) {
        User user = account(principal);
        user.setAvatarUrl(null);
        users.saveAndFlush(user);
        return ApiResponse.success("Đã khôi phục avatar mặc định", new AvatarState(null));
    }
    @PostMapping(value="/photo", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ApiResponse<AvatarState> upload(@AuthenticationPrincipal CurrentUser principal, @RequestPart("file") MultipartFile file) {
        User user = account(principal);
        // Store only re-encoded, bounded JPEG; never store original bytes or filenames.
        user.setAvatarUrl(normalizePhoto(file));
        users.saveAndFlush(user);
        return ApiResponse.success("Đã lưu ảnh đại diện", new AvatarState(user.getAvatarUrl()));
    }
    static String normalizePhoto(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > 1024L * 1024)
            throw bad("Ảnh tải lên phải nhỏ hơn 1 MB sau khi nén.");
        try (InputStream input = file.getInputStream();
             ImageInputStream stream = ImageIO.createImageInputStream(input)) {
            if (stream == null) throw bad("Không đọc được ảnh.");
            Iterator<ImageReader> candidates = ImageIO.getImageReaders(stream);
            if (!candidates.hasNext()) throw bad("Ảnh không hợp lệ.");
            ImageReader reader = candidates.next();
            try {
                String format = reader.getFormatName();
                if (!format.equalsIgnoreCase("JPEG") && !format.equalsIgnoreCase("PNG"))
                    throw bad("Chỉ chấp nhận JPEG hoặc PNG đã được nén.");
                reader.setInput(stream, true, true);
                int w = reader.getWidth(0), h = reader.getHeight(0);
                if (w < 1 || h < 1 || w > 1024 || h > 1024) throw bad("Kích thước ảnh không hợp lệ.");
                BufferedImage source = reader.read(0);
                if (source == null) throw bad("Không đọc được ảnh.");
                BufferedImage output = new BufferedImage(384, 384, BufferedImage.TYPE_INT_RGB);
                Graphics2D g = output.createGraphics();
                try {
                    g.setColor(Color.WHITE);
                    g.fillRect(0, 0, 384, 384);
                    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                    int side = Math.min(w, h), x = (w - side) / 2, y = (h - side) / 2;
                    g.drawImage(source, 0, 0, 384, 384, x, y, x + side, y + side, null);
                } finally { g.dispose(); }
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                if (!ImageIO.write(output, "jpeg", bytes)) throw bad("Không thể mã hóa ảnh.");
                return "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(bytes.toByteArray());
            } finally { reader.dispose(); }
        } catch (IOException ex) {
            throw bad("Ảnh không hợp lệ hoặc bị hỏng.");
        }
    }
    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
