package com.laundryku.backend.controller;
import com.laundryku.backend.exception.BusinessException;
import com.laundryku.backend.model.Pelanggan;
import com.laundryku.backend.model.Pesanan;
import com.laundryku.backend.model.User;
import com.laundryku.backend.repository.*;
import com.laundryku.backend.service.AktivitasService;
import com.laundryku.backend.service.AuthService;
import com.laundryku.backend.service.IdGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.OffsetDateTime;
import java.util.*;

@RestController @RequestMapping("/api/pelanggan") @RequiredArgsConstructor
public class PelangganController {
    private final PelangganRepository repo;
    private final PesananRepository pesananRepo;
    private final AuthService authService;
    private final AktivitasService aktivitas;

    private static String digits(String s) { return s == null ? "" : s.replaceAll("\\D", ""); }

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

    private List<Pelanggan> aktif() {
        return repo.findAll().stream().filter(p -> !p.isTerhapus()).toList();
    }

    private Pelanggan find(String id) {
        return repo.findById(id).filter(p -> !p.isTerhapus())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Pelanggan tidak ditemukan."));
    }

    /** Validasi nama + tolak nomor telepon yang sudah dipakai pelanggan lain. */
    private void validate(String nama, String telepon, String exceptId) {
        if (nama.isBlank())
            throw new BusinessException(HttpStatus.BAD_REQUEST, "VALIDATION", "Nama pelanggan wajib diisi.", Map.of("nama", "Nama pelanggan wajib diisi."));
        String d = digits(telepon);
        if (d.isEmpty()) return;
        aktif().stream()
                .filter(p -> !p.getId().equals(exceptId) && d.equals(digits(p.getTelepon())))
                .findFirst()
                .ifPresent(p -> {
                    String msg = "Nomor " + p.getTelepon() + " sudah terdaftar atas nama " + p.getNama() + " (" + p.getId() + ").";
                    throw new BusinessException(HttpStatus.CONFLICT, "DUPLICATE", msg, Map.of(
                            "telepon", msg,
                            "pelangganId", p.getId(),
                            "pelangganNama", p.getNama()));
                });
    }

    @GetMapping
    public Map<String, Object> list(@RequestHeader(value = "Authorization", required = false) String auth,
                                    @RequestParam(defaultValue = "") String q,
                                    @RequestParam(defaultValue = "1") int page,
                                    @RequestParam(defaultValue = "5") int size) {
        authService.validateToken(auth);
        String nq = q.toLowerCase().trim();
        var filtered = aktif().stream()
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
        return toDto(find(id));
    }

    @GetMapping("/cek-duplikat")
    public List<Pelanggan> cekDuplikat(@RequestHeader(value = "Authorization", required = false) String auth,
                                       @RequestParam(defaultValue = "") String nama,
                                       @RequestParam(defaultValue = "") String telepon,
                                       @RequestParam(defaultValue = "") String exceptId) {
        authService.validateToken(auth);
        String d = digits(telepon);
        return aktif().stream()
                .filter(p -> !p.getId().equals(exceptId) &&
                        ((!d.isEmpty() && d.equals(digits(p.getTelepon()))) ||
                         (!nama.isBlank() && p.getNama().trim().equalsIgnoreCase(nama.trim()))))
                .toList();
    }

    @PostMapping
    public Map<String, Object> create(@RequestHeader(value = "Authorization", required = false) String auth,
                                      @RequestBody Map<String, String> body) {
        User me = authService.validateToken(auth);
        String nama = Objects.toString(body.get("nama"), "").trim();
        String telepon = Objects.toString(body.get("telepon"), "").trim();
        validate(nama, telepon, "");
        String nextId = IdGenerator.next("PL", 3, repo.findAll().stream().map(Pelanggan::getId).toList());
        Pelanggan p = repo.save(Pelanggan.builder()
                .id(nextId)
                .nama(nama)
                .telepon(telepon)
                .dibuat(OffsetDateTime.now())
                .dihapus(false)
                .build());
        aktivitas.catat(me, "PELANGGAN_TAMBAH", "Menambah pelanggan " + p.getId() + " · " + nama + (telepon.isEmpty() ? "" : " · " + telepon) + ".");
        return toDto(p);
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String, Object> update(@RequestHeader(value = "Authorization", required = false) String auth,
                                      @PathVariable String id, @RequestBody Map<String, String> body) {
        User me = authService.validateToken(auth);
        Pelanggan p = find(id);
        String namaLama = p.getNama();
        String teleponLama = Objects.toString(p.getTelepon(), "");
        String nama = Objects.toString(body.get("nama"), p.getNama()).trim();
        String telepon = Objects.toString(body.get("telepon"), "").trim();
        validate(nama, telepon, id);
        p.setNama(nama);
        p.setTelepon(telepon);
        Pelanggan saved = repo.save(p);

        // Sinkronkan nama & telepon ke pesanan pelanggan ini supaya Dashboard,
        // Pesanan, dan Riwayat ikut menampilkan data terbaru.
        List<Pesanan> milik = pesananRepo.findAll().stream().filter(o -> id.equals(o.getPelangganId())).toList();
        for (Pesanan o : milik) {
            o.setPelangganNama(nama);
            o.setPelangganTelepon(telepon);
        }
        pesananRepo.saveAll(milik);
        List<String> ubah = new ArrayList<>();
        if (!namaLama.equals(nama)) ubah.add("nama \"" + namaLama + "\" → \"" + nama + "\"");
        if (!teleponLama.equals(telepon)) ubah.add("telepon " + (teleponLama.isEmpty() ? "-" : teleponLama) + " → " + (telepon.isEmpty() ? "-" : telepon));
        aktivitas.catat(me, "PELANGGAN_EDIT", "Mengubah pelanggan " + id + (ubah.isEmpty() ? " (tanpa perubahan)." : ": " + String.join(", ", ubah) + "."));
        return toDto(saved);
    }

    /**
     * Hapus pelanggan (Admin) beserta SEMUA pesanan & pembayarannya.
     * Ditolak bila masih ada pesanan yang belum diambil (cucian masih di toko).
     */
    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, Object> delete(@RequestHeader(value = "Authorization", required = false) String auth,
                                      @PathVariable String id) {
        User me = authService.validateToken(auth);
        if (!"ADMIN".equals(me.getRole()))
            throw new BusinessException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Hanya Admin yang dapat menghapus pelanggan.");
        Pelanggan p = find(id);
        long aktifPesanan = pesananRepo.findAll().stream()
                .filter(o -> id.equals(o.getPelangganId()) && !"DIAMBIL".equals(o.getStatus()))
                .count();
        if (aktifPesanan > 0)
            throw new BusinessException(HttpStatus.CONFLICT, "HAS_ACTIVE_ORDERS",
                    p.getNama() + " masih punya " + aktifPesanan + " pesanan yang belum diambil. Selesaikan dulu sebelum menghapus.");
        List<Pesanan> milik = pesananRepo.findAll().stream().filter(o -> id.equals(o.getPelangganId())).toList();
        pesananRepo.deleteAll(milik);
        repo.delete(p);
        aktivitas.catat(me, "PELANGGAN_HAPUS", "Menghapus pelanggan " + id + " · " + p.getNama() +
                (milik.isEmpty() ? "." : " beserta " + milik.size() + " pesanan (" + String.join(", ", milik.stream().map(Pesanan::getId).toList()) + ")."));
        return Map.of("ok", true, "id", id, "pesananDihapus", milik.size());
    }
}
