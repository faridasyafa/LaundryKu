package com.laundryku.backend.service;
import com.laundryku.backend.exception.BusinessException;
import com.laundryku.backend.model.*;
import com.laundryku.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import java.time.OffsetDateTime;
import java.util.*;

@Service @RequiredArgsConstructor
public class AuthService {
    private final UserRepository userRepo;
    private final SesiRepository sesiRepo;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public Map<String, Object> login(String username, String password) {
        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Username atau password salah."));
        if (!encoder.matches(password, user.getPassword()))
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Username atau password salah.");
        if (!user.isAktif())
            throw new BusinessException(HttpStatus.FORBIDDEN, "ACCOUNT_INACTIVE", "Akun Anda dinonaktifkan.");
        String token = UUID.randomUUID().toString();
        OffsetDateTime expiresAt = OffsetDateTime.now().plusHours(12);
        sesiRepo.save(Sesi.builder().token(token).user(user).expiresAt(expiresAt).build());
        return Map.of("token", token, "user", user, "expiresAt", expiresAt);
    }

    public User validateToken(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer "))
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED", "Sesi tidak valid.");
        Sesi sesi = sesiRepo.findById(authHeader.substring(7))
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED", "Sesi berakhir."));
        if (sesi.getExpiresAt().isBefore(OffsetDateTime.now())) {
            sesiRepo.delete(sesi);
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED", "Sesi berakhir.");
        }
        if (!sesi.getUser().isAktif())
            throw new BusinessException(HttpStatus.FORBIDDEN, "ACCOUNT_INACTIVE", "Akun nonaktif.");
        return sesi.getUser();
    }

    public void logout(String authHeader) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) sesiRepo.deleteById(authHeader.substring(7));
    }
}
