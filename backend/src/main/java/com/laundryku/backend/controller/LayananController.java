package com.laundryku.backend.controller;
import com.laundryku.backend.exception.BusinessException;
import com.laundryku.backend.model.*;
import com.laundryku.backend.repository.LayananRepository;
import com.laundryku.backend.service.AktivitasService;
import com.laundryku.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/layanan") @RequiredArgsConstructor
public class LayananController {
    private final LayananRepository repo;
    private final AuthService authService;
    private final AktivitasService aktivitas;

    private User requireAdmin(String auth) {
        User u = authService.validateToken(auth);
        if (!"ADMIN".equals(u.getRole()))
            throw new BusinessException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Hanya Admin yang dapat mengelola layanan.");
        return u;
    }

    @GetMapping
    public List<Layanan> list(@RequestHeader(value = "Authorization", required = false) String auth,
                              @RequestParam(required = false) Boolean aktif) {
        authService.validateToken(auth);
        return repo.findAll().stream()
                .filter(l -> aktif == null || l.isAktif() == aktif)
                .toList();
    }

    @PostMapping
    public Layanan create(@RequestHeader(value = "Authorization", required = false) String auth,
                          @RequestBody Map<String, Object> body) {
        User me = requireAdmin(auth);
        String jenis = String.valueOf(body.getOrDefault("jenis", "KILOAN"));
        String nextId = String.format("LY-%03d", repo.count() + 1);
        Layanan saved = repo.save(Layanan.builder()
                .id(nextId)
                .nama(String.valueOf(body.get("nama")).trim())
                .jenis(jenis)
                .satuan("KILOAN".equals(jenis) ? "kg" : "buah")
                .tarif(Integer.parseInt(String.valueOf(body.get("tarif"))))
                .aktif(true)
                .build());
        aktivitas.catat(me, "LAYANAN_TAMBAH", "Menambah layanan " + nextId + " · " + saved.getNama() + " · Rp" + saved.getTarif() + "/" + saved.getSatuan() + ".");
        return saved;
    }

    @PutMapping("/{id}")
    public Layanan update(@RequestHeader(value = "Authorization", required = false) String auth,
                          @PathVariable String id, @RequestBody Map<String, Object> body) {
        User me = requireAdmin(auth);
        Layanan l = repo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Layanan tidak ditemukan."));
        if (body.containsKey("nama")) l.setNama(String.valueOf(body.get("nama")).trim());
        if (body.containsKey("jenis")) {
            String jenis = String.valueOf(body.get("jenis"));
            l.setJenis(jenis);
            l.setSatuan("KILOAN".equals(jenis) ? "kg" : "buah");
        }
        if (body.containsKey("tarif")) l.setTarif(Integer.parseInt(String.valueOf(body.get("tarif"))));
        if (body.containsKey("aktif")) l.setAktif(Boolean.parseBoolean(String.valueOf(body.get("aktif"))));
        Layanan saved = repo.save(l);
        aktivitas.catat(me, "LAYANAN_EDIT", "Mengubah layanan " + id + " · " + saved.getNama() + " · Rp" + saved.getTarif() + "/" + saved.getSatuan() + (saved.isAktif() ? "" : " · nonaktif") + ".");
        return saved;
    }
}
