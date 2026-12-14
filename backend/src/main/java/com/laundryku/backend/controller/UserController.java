package com.laundryku.backend.controller;
import com.laundryku.backend.exception.BusinessException;
import com.laundryku.backend.model.User;
import com.laundryku.backend.repository.SesiRepository;
import com.laundryku.backend.repository.UserRepository;
import com.laundryku.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.time.OffsetDateTime;
import java.util.*;

@RestController @RequestMapping("/api/users") @RequiredArgsConstructor
public class UserController {
    private final UserRepository userRepo;
    private final SesiRepository sesiRepo;
    private final AuthService authService;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    private User requireAdmin(String auth) {
        User current = authService.validateToken(auth);
        if (!"ADMIN".equals(current.getRole()))
            throw new BusinessException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Kamu tidak memiliki akses ke halaman ini.");
        return current;
    }

    @GetMapping
    public Map<String, Object> list(@RequestHeader(value = "Authorization", required = false) String auth,
                                    @RequestParam(defaultValue = "") String q,
                                    @RequestParam(defaultValue = "1") int page,
                                    @RequestParam(defaultValue = "5") int size) {
        requireAdmin(auth);
        String nq = q.toLowerCase().trim();
        List<User> filtered = userRepo.findAll().stream()
                .filter(u -> nq.isEmpty() || u.getNama().toLowerCase().contains(nq) || u.getUsername().toLowerCase().contains(nq))
                .toList();
        int total = filtered.size();
        int p = Math.max(1, page);
        int from = Math.min((p - 1) * size, total);
        int to = Math.min(from + size, total);
        return Map.of("items", filtered.subList(from, to), "total", total, "page", p, "size", size);
    }

    @PostMapping
    public User create(@RequestHeader(value = "Authorization", required = false) String auth,
                       @RequestBody Map<String, Object> body) {
        requireAdmin(auth);
        String username = String.valueOf(body.getOrDefault("username", "")).toLowerCase().trim();
        if (userRepo.findByUsername(username).isPresent())
            throw new BusinessException(HttpStatus.CONFLICT, "DUPLICATE", "Username sudah digunakan.", Map.of("username", "Username sudah digunakan."));
        return userRepo.save(User.builder()
                .nama(String.valueOf(body.get("nama")).trim())
                .username(username)
                .password(encoder.encode(String.valueOf(body.get("password"))))
                .role(String.valueOf(body.getOrDefault("role", "PETUGAS")))
                .aktif(true)
                .dibuat(OffsetDateTime.now())
                .build());
    }

    @PutMapping("/{id}")
    public User update(@RequestHeader(value = "Authorization", required = false) String auth,
                       @PathVariable Long id, @RequestBody Map<String, Object> body) {
        requireAdmin(auth);
        User u = userRepo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User tidak ditemukan."));
        String username = String.valueOf(body.getOrDefault("username", u.getUsername())).toLowerCase().trim();
        userRepo.findByUsername(username).ifPresent(other -> {
            if (!other.getId().equals(id))
                throw new BusinessException(HttpStatus.CONFLICT, "DUPLICATE", "Username sudah digunakan.", Map.of("username", "Username sudah digunakan."));
        });
        u.setNama(String.valueOf(body.get("nama")).trim());
        u.setUsername(username);
        u.setRole(String.valueOf(body.get("role")));
        if (body.get("password") != null && !String.valueOf(body.get("password")).isBlank()) {
            u.setPassword(encoder.encode(String.valueOf(body.get("password"))));
        }
        return userRepo.save(u);
    }

    @PatchMapping("/{id}/status")
    public User setAktif(@RequestHeader(value = "Authorization", required = false) String auth,
                         @PathVariable Long id, @RequestBody Map<String, Object> body) {
        User me = requireAdmin(auth);
        boolean aktif = Boolean.parseBoolean(String.valueOf(body.get("aktif")));
        if (me.getId().equals(id) && !aktif)
            throw new BusinessException(HttpStatus.BAD_REQUEST, "VALIDATION", "Kamu tidak dapat menonaktifkan akunmu sendiri.");
        User u = userRepo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User tidak ditemukan."));
        u.setAktif(aktif);
        return userRepo.save(u);
    }

    /** Hapus akun (Admin). Admin tidak bisa menghapus akunnya sendiri. Sesi login akun itu ikut dihapus. */
    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@RequestHeader(value = "Authorization", required = false) String auth,
                                      @PathVariable Long id) {
        User me = requireAdmin(auth);
        if (me.getId().equals(id))
            throw new BusinessException(HttpStatus.BAD_REQUEST, "VALIDATION", "Kamu tidak dapat menghapus akunmu sendiri.");
        User u = userRepo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User tidak ditemukan."));
        sesiRepo.deleteAll(sesiRepo.findAll().stream().filter(s -> s.getUser().getId().equals(id)).toList());
        userRepo.delete(u);
        return Map.of("ok", true, "id", id);
    }
}
