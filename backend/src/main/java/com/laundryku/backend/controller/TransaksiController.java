package com.laundryku.backend.controller;
import com.laundryku.backend.model.Pesanan;
import com.laundryku.backend.repository.PesananRepository;
import com.laundryku.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/transaksi") @RequiredArgsConstructor
public class TransaksiController {
    private final PesananRepository pesananRepo;
    private final AuthService authService;

    @GetMapping
    public Map<String, Object> list(@RequestHeader(value = "Authorization", required = false) String auth,
                                    @RequestParam(defaultValue = "") String q,
                                    @RequestParam(defaultValue = "") String filter,
                                    @RequestParam(defaultValue = "") String tanggal,
                                    @RequestParam(defaultValue = "1") int page,
                                    @RequestParam(defaultValue = "4") int size) {
        authService.validateToken(auth);
        String nq = q.toLowerCase().trim();
        var filtered = pesananRepo.findAll().stream()
                .filter(o -> "LUNAS".equals(o.getStatusPembayaran()) && o.getBayarWaktu() != null)
                .filter(o -> nq.isEmpty() || o.getId().toLowerCase().contains(nq) ||
                        o.getPelangganNama().toLowerCase().contains(nq) ||
                        (o.getPelangganTelepon() != null && o.getPelangganTelepon().contains(nq)))
                .filter(o -> filter.isEmpty() || ("DIAMBIL".equals(filter) ? "DIAMBIL".equals(o.getStatus()) : !"DIAMBIL".equals(o.getStatus())))
                .filter(o -> tanggal.isEmpty() || o.getBayarWaktu().toLocalDate().toString().equals(tanggal))
                .sorted(Comparator.comparing(Pesanan::getBayarWaktu).reversed())
                .toList();
        int total = filtered.size();
        int p = Math.max(1, page);
        int from = Math.min((p - 1) * size, total);
        int to = Math.min(from + size, total);
        return Map.of("items", filtered.subList(from, to), "total", total, "page", p, "size", size);
    }
}
