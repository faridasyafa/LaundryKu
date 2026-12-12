package com.laundryku.backend.controller;
import com.laundryku.backend.exception.BusinessException;
import com.laundryku.backend.model.Pelanggan;
import com.laundryku.backend.repository.*;
import com.laundryku.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.time.OffsetDateTime;
import java.util.*;

@RestController @RequestMapping("/api/pelanggan") @RequiredArgsConstructor
public class PelangganController {
    private final PelangganRepository repo;
    private final PesananRepository pesananRepo;
    private final AuthService authService;

    private Map<String, Object> toDto(Pelanggan p) {
        long count = pesananRepo.findAll().stream().filter(o -> p.getId().equals(o.getPelangganId())).count();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("nama", p.getNama());
        m.put("telepon", p.getTelepon());
        m.put("dibuat", p.getDibuat());
        m.put("jumlahPesanan", count);
        return m;
    }

    @GetMapping
    public Map<String, Object> list(@RequestHeader(value = "Authorization", required = false) String auth,
                                    @RequestParam(defaultValue = "") String q,
                                    @RequestParam(defaultValue = "1") int page,
                                    @RequestParam(defaultValue = "5") int size) {
        authService.validateToken(auth);
        String nq = q.toLowerCase().trim();
        var filtered = repo.findAll().stream()
                .filter(p -> nq.isEmpty() || p.getNama().toLowerCase().contains(nq) ||
                        (p.getTelepon() != null && p.getTelepon().contains(nq)) ||
                        p.getId().toLowerCase().contains(nq))
                .map(this::toDto)
                .toList();
        int total = filtered.size();
        int p = Math.max(1, page);
        int from = Math.min((p - 1) * size, total);
        int to = Math.min(from + size, total);
        return Map.of("items", filtered.subList(from, to), "total", total, "page", p, "size", size);
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@RequestHeader(value = "Authorization", required = false) String auth, @PathVariable String id) {
        authService.validateToken(auth);
        Pelanggan p = repo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Pelanggan tidak ditemukan."));
        return toDto(p);
    }

    @GetMapping("/cek-duplikat")
    public List<Pelanggan> cekDuplikat(@RequestHeader(value = "Authorization", required = false) String auth,
                                       @RequestParam(defaultValue = "") String nama,
                                       @RequestParam(defaultValue = "") String telepon,
                                       @RequestParam(defaultValue = "") String exceptId) {
        authService.validateToken(auth);
        String digits = telepon.replaceAll("\\D", "");
        return repo.findAll().stream()
                .filter(p -> !p.getId().equals(exceptId) &&
                        ((!digits.isEmpty() && p.getTelepon() != null && p.getTelepon().replaceAll("\\D", "").equals(digits)) ||
                         (!nama.isBlank() && p.getNama().equalsIgnoreCase(nama.trim()))))
                .toList();
    }

    @PostMapping
    public Map<String, Object> create(@RequestHeader(value = "Authorization", required = false) String auth,
                                      @RequestBody Map<String, String> body) {
        authService.validateToken(auth);
        String nextId = String.format("PL-%03d", repo.count() + 1);
        Pelanggan p = repo.save(Pelanggan.builder()
                .id(nextId)
                .nama(body.getOrDefault("nama", "").trim())
                .telepon(body.getOrDefault("telepon", "").trim())
                .dibuat(OffsetDateTime.now())
                .build());
        return toDto(p);
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(@RequestHeader(value = "Authorization", required = false) String auth,
                                      @PathVariable String id, @RequestBody Map<String, String> body) {
        authService.validateToken(auth);
        Pelanggan p = repo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Pelanggan tidak ditemukan."));
        p.setNama(body.getOrDefault("nama", p.getNama()).trim());
        p.setTelepon(body.getOrDefault("telepon", "").trim());
        return toDto(repo.save(p));
    }
}
