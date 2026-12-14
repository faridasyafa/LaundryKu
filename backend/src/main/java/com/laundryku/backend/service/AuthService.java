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
    private final AktivitasService aktivitas;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public Map<String, Object> login(String username, String password) {
        User user = userRepo.findByUsername(username == null ? "" : username.toLowerCase().trim()).orElse(null);
        if (user == null || !encoder.matches(password == null ? "" : password, user.getPassword())) {
            aktivitas.catat(null, "LOGIN_GAGAL", "Percobaan login gagal untuk username \"" + username + "\".");
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Username atau password salah.");
        }
        if (!user.isAktif()) {
            aktivitas.catat(user, "LOGIN_GAGAL", "Akun nonaktif mencoba login.");
            throw new BusinessException(HttpStatus.FORBIDDEN, "ACCOUNT_INACTIVE", "Akun Anda dinonaktifkan.");
        }
        String token = UUID.randomUUID().toString();
        OffsetDateTime expiresAt = OffsetDateTime.now().plusHours(12);
        sesiRepo.save(Sesi.builder().token(token).user(user).expiresAt(expiresAt).build());
        aktivitas.catat(user, "LOGIN", "Masuk ke aplikasi.");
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
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            sesiRepo.findById(authHeader.substring(7)).ifPresent(s -> {
                aktivitas.catat(s.getUser(), "LOGOUT", "Keluar dari aplikasi.");
                sesiRepo.delete(s);
            });
        }
    }
}
