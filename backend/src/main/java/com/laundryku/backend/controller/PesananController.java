package com.laundryku.backend.controller;
import com.laundryku.backend.exception.BusinessException;
import com.laundryku.backend.model.*;
import com.laundryku.backend.repository.*;
import com.laundryku.backend.service.AktivitasService;
import com.laundryku.backend.service.AuthService;
import com.laundryku.backend.service.IdGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.time.*;
import java.util.*;

@RestController @RequestMapping("/api/pesanan") @RequiredArgsConstructor
public class PesananController {
    private final PesananRepository pesananRepo;
    private final PelangganRepository pelangganRepo;
    private final LayananRepository layananRepo;
    private final AuthService authService;
    private final AktivitasService aktivitas;
    private static final List<String> FLOW = List.of("DITERIMA", "DIPROSES", "SELESAI", "DIAMBIL");

    @GetMapping
    public Map<String, Object> list(@RequestHeader(value = "Authorization", required = false) String auth,
                                    @RequestParam(defaultValue = "") String q,
                                    @RequestParam(defaultValue = "") String status,
                                    @RequestParam(defaultValue = "") String tanggal,
                                    @RequestParam(defaultValue = "1") int page,
                                    @RequestParam(defaultValue = "4") int size) {
        authService.validateToken(auth);
        String nq = q.toLowerCase().trim();
        var filtered = pesananRepo.findAll().stream()
                .filter(o -> nq.isEmpty() || o.getId().toLowerCase().contains(nq) ||
                        o.getPelangganNama().toLowerCase().contains(nq) ||
                        (o.getPelangganTelepon() != null && o.getPelangganTelepon().contains(nq)))
                .filter(o -> status.isEmpty() || status.equals(o.getStatus()))
                .filter(o -> tanggal.isEmpty() || (o.getTanggalMasuk() != null && o.getTanggalMasuk().toLocalDate().toString().equals(tanggal)))
                .sorted(Comparator.comparing(Pesanan::getTanggalMasuk).reversed())
                .toList();
        int total = filtered.size();
        int p = Math.max(1, page);
        int from = Math.min((p - 1) * size, total);
        int to = Math.min(from + size, total);
        return Map.of("items", filtered.subList(from, to), "total", total, "page", p, "size", size);
    }

    @GetMapping("/belum-lunas")
    public List<Pesanan> belumLunas(@RequestHeader(value = "Authorization", required = false) String auth) {
        authService.validateToken(auth);
        return pesananRepo.findAll().stream()
                .filter(o -> "BELUM_LUNAS".equals(o.getStatusPembayaran()))
                .sorted(Comparator.comparing(Pesanan::getTanggalMasuk).reversed())
                .toList();
    }

    @GetMapping("/{id}")
    public Pesanan get(@RequestHeader(value = "Authorization", required = false) String auth, @PathVariable String id) {
        authService.validateToken(auth);
        return pesananRepo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Pesanan tidak ditemukan."));
    }

    @PostMapping
    public Pesanan create(@RequestHeader(value = "Authorization", required = false) String auth,
                          @RequestBody Map<String, Object> body) {
        User me = authService.validateToken(auth);
        String pelangganId = String.valueOf(body.get("pelangganId"));
        Pelanggan pel = pelangganRepo.findById(pelangganId)
                .filter(x -> !x.isTerhapus())
                .orElseThrow(() -> new BusinessException(HttpStatus.BAD_REQUEST, "VALIDATION", "Pilih pelanggan terdaftar untuk melanjutkan."));
        Object rawObj = body.get("items");
        if (!(rawObj instanceof List<?> rawList) || rawList.isEmpty())
            throw new BusinessException(HttpStatus.BAD_REQUEST, "VALIDATION", "Minimal 1 rincian layanan diperlukan.");

        List<PesananItem> items = new ArrayList<>();
        int total = 0;
        for (Object itemObj : rawList) {
            if (!(itemObj instanceof Map<?, ?> raw)) continue;
            Layanan lay = layananRepo.findById(String.valueOf(raw.get("layananId")))
                    .orElseThrow(() -> new BusinessException(HttpStatus.BAD_REQUEST, "VALIDATION", "Layanan tidak ditemukan."));
            double qty = Double.parseDouble(String.valueOf(raw.get("kuantitas")));
            int sub = (int) Math.round(qty * lay.getTarif());
            total += sub;
            items.add(PesananItem.builder()
                    .layananId(lay.getId()).nama(lay.getNama()).jenis(lay.getJenis())
                    .satuan(lay.getSatuan()).kuantitas(qty).tarif(lay.getTarif()).subtotal(sub)
                    .build());
        }

        OffsetDateTime now = OffsetDateTime.now();
        String nextId = IdGenerator.next("PJ", 5, pesananRepo.findAll().stream().map(Pesanan::getId).toList());
        Pesanan saved = pesananRepo.save(Pesanan.builder()
                .id(nextId)
                .pelangganId(pel.getId())
                .pelangganNama(pel.getNama())
                .pelangganTelepon(pel.getTelepon())
                .tanggalMasuk(now)
                .petugasNama(me.getNama())
                .status("DITERIMA")
                .statusPembayaran("BELUM_LUNAS")
                .total(total)
                .items(items)
                .riwayatStatus(new ArrayList<>(List.of(PesananStatusLog.builder().status("DITERIMA").waktu(now).build())))
                .build());
        aktivitas.catat(me, "PESANAN_BUAT", "Membuat pesanan " + nextId + " untuk " + pel.getNama() + " (" + pel.getId() + "), total Rp" + String.format("%,d", total).replace(',', '.') + ".");
        return saved;
    }

    @PatchMapping("/{id}/status")
    public Pesanan updateStatus(@RequestHeader(value = "Authorization", required = false) String auth,
                                @PathVariable String id, @RequestBody Map<String, String> body) {
        User me = authService.validateToken(auth);
        Pesanan o = pesananRepo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Pesanan tidak ditemukan."));
        String target = body.get("status");
        int idx = FLOW.indexOf(o.getStatus());
        if (idx < 0 || idx + 1 >= FLOW.size() || !FLOW.get(idx + 1).equals(target))
            throw new BusinessException(HttpStatus.CONFLICT, "INVALID_TRANSITION", "Status hanya bergerak ke tahap berikutnya.");
        if ("DIAMBIL".equals(target) && !"LUNAS".equals(o.getStatusPembayaran()))
            throw new BusinessException(HttpStatus.CONFLICT, "INVALID_TRANSITION", "Pesanan harus Selesai dan pembayaran Lunas.");
        o.setStatus(target);
        o.getRiwayatStatus().add(PesananStatusLog.builder().status(target).waktu(OffsetDateTime.now()).build());
        Pesanan saved = pesananRepo.save(o);
        aktivitas.catat(me, "PESANAN_STATUS", "Mengubah status " + id + " (" + o.getPelangganNama() + ") menjadi " + target + ".");
        return saved;
    }

    @PostMapping("/{id}/pembayaran")
    public Pesanan bayar(@RequestHeader(value = "Authorization", required = false) String auth,
                         @PathVariable String id, @RequestBody Map<String, Object> body) {
        User me = authService.validateToken(auth);
        Pesanan o = pesananRepo.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Pesanan tidak ditemukan."));
        if ("LUNAS".equals(o.getStatusPembayaran()))
            throw new BusinessException(HttpStatus.CONFLICT, "ALREADY_PAID", "Pembayaran sebelumnya tetap tersimpan.");
        int nominal = Integer.parseInt(String.valueOf(body.get("nominal")));
        if (nominal < o.getTotal())
            throw new BusinessException(HttpStatus.BAD_REQUEST, "INSUFFICIENT_PAYMENT", "Nominal pembayaran kurang.");
        o.setStatusPembayaran("LUNAS");
        o.setBayarNominal(nominal);
        o.setBayarKembalian(nominal - o.getTotal());
        o.setBayarWaktu(OffsetDateTime.now());
        o.setBayarPetugasNama(me.getNama());
        Pesanan saved = pesananRepo.save(o);
        aktivitas.catat(me, "PEMBAYARAN", "Menerima pembayaran " + id + " dari " + o.getPelangganNama() + ": Rp" +
                String.format("%,d", o.getTotal()).replace(',', '.') + " (dibayar Rp" + String.format("%,d", nominal).replace(',', '.') + ").");
        return saved;
    }
}
