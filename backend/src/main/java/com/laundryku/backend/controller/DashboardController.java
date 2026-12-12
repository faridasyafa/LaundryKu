package com.laundryku.backend.controller;
import com.laundryku.backend.model.Pesanan;
import com.laundryku.backend.repository.PesananRepository;
import com.laundryku.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

@RestController @RequestMapping("/api/dashboard") @RequiredArgsConstructor
public class DashboardController {
    private final PesananRepository pesananRepo;
    private final AuthService authService;

    @GetMapping("/ringkasan")
    public Map<String, Object> ringkasan(@RequestHeader(value = "Authorization", required = false) String auth) {
        authService.validateToken(auth);
        var all = pesananRepo.findAll();
        LocalDate today = LocalDate.now();
        long hariIni = all.stream().filter(o -> o.getTanggalMasuk() != null && o.getTanggalMasuk().toLocalDate().equals(today)).count();
        long diterima = all.stream().filter(o -> "DITERIMA".equals(o.getStatus())).count();
        long diproses = all.stream().filter(o -> "DIPROSES".equals(o.getStatus())).count();
        long selesai = all.stream().filter(o -> "SELESAI".equals(o.getStatus())).count();
        long belumLunas = all.stream().filter(o -> "BELUM_LUNAS".equals(o.getStatusPembayaran()) && !"DIAMBIL".equals(o.getStatus())).count();

        var terbaru = all.stream().sorted(Comparator.comparing(Pesanan::getTanggalMasuk).reversed()).limit(4).toList();
        var pekerjaan = all.stream().filter(o -> !"DIAMBIL".equals(o.getStatus())).sorted(Comparator.comparing(Pesanan::getTanggalMasuk).reversed()).limit(4).toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("pesananHariIni", hariIni);
        res.put("diterima", diterima);
        res.put("diproses", diproses);
        res.put("selesai", selesai);
        res.put("belumLunas", belumLunas);
        res.put("terbaru", terbaru);
        res.put("pekerjaan", pekerjaan);
        return res;
    }
}
