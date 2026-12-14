package com.laundryku.backend.controller;
import com.laundryku.backend.exception.BusinessException;
import com.laundryku.backend.model.AktivitasLog;
import com.laundryku.backend.model.User;
import com.laundryku.backend.repository.AktivitasLogRepository;
import com.laundryku.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.time.ZoneId;
import java.util.*;

@RestController @RequestMapping("/api/aktivitas") @RequiredArgsConstructor
public class AktivitasController {
    private static final ZoneId WIB = ZoneId.of("Asia/Jakarta");
    private final AktivitasLogRepository repo;
    private final AuthService authService;

    @GetMapping
    public Map<String, Object> list(@RequestHeader(value = "Authorization", required = false) String auth,
                                    @RequestParam(defaultValue = "") String q,
                                    @RequestParam(defaultValue = "") String kategori,
                                    @RequestParam(defaultValue = "") String tanggal,
                                    @RequestParam(defaultValue = "1") int page,
                                    @RequestParam(defaultValue = "10") int size) {
        User me = authService.validateToken(auth);
        if (!"ADMIN".equals(me.getRole()))
            throw new BusinessException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Kamu tidak memiliki akses ke halaman ini.");
        String nq = q.toLowerCase().trim();
        List<AktivitasLog> filtered = repo.findAll().stream()
                .filter(a -> kategori.isEmpty() || (a.getAksi() != null && a.getAksi().startsWith(kategori)))
                .filter(a -> tanggal.isEmpty() || a.getWaktu().atZoneSameInstant(WIB).toLocalDate().toString().equals(tanggal))
                .filter(a -> nq.isEmpty() || (a.getUserNama() != null && a.getUserNama().toLowerCase().contains(nq)) ||
                        (a.getKeterangan() != null && a.getKeterangan().toLowerCase().contains(nq)))
                .sorted(Comparator.comparing(AktivitasLog::getWaktu).thenComparing(AktivitasLog::getId).reversed())
                .toList();
        int total = filtered.size();
        int p = Math.max(1, page);
        int from = Math.min((p - 1) * size, total);
        int to = Math.min(from + size, total);
        return Map.of("items", filtered.subList(from, to), "total", total, "page", p, "size", size);
    }
}
