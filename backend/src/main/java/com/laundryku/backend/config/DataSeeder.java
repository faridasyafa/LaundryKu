package com.laundryku.backend.config;
import com.laundryku.backend.model.Layanan;
import com.laundryku.backend.model.User;
import com.laundryku.backend.model.Pelanggan;
import com.laundryku.backend.model.Pesanan;
import com.laundryku.backend.repository.LayananRepository;
import com.laundryku.backend.repository.PelangganRepository;
import com.laundryku.backend.repository.PesananRepository;
import com.laundryku.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.OffsetDateTime;
import java.util.*;

@Component @RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepo;
    private final LayananRepository layananRepo;
    private final PelangganRepository pelangganRepo;
    private final PesananRepository pesananRepo;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    @Override public void run(String... args) {
        if (userRepo.count() == 0) {
            userRepo.save(User.builder().nama("Admin LaundryKu").username("admin")
                    .password(encoder.encode("admin123")).role("ADMIN").aktif(true).dibuat(OffsetDateTime.now()).build());
            userRepo.save(User.builder().nama("Nadia Putri").username("nadia.petugas")
                    .password(encoder.encode("petugas123")).role("PETUGAS").aktif(true).dibuat(OffsetDateTime.now()).build());
        }
        // Layanan default, supaya pesanan bisa langsung dibuat di database baru.
        if (layananRepo.count() == 0) {
            layananRepo.save(Layanan.builder().id("LY-001").nama("Cuci + Setrika")
                    .jenis("KILOAN").satuan("kg").tarif(7000).aktif(true).build());
            layananRepo.save(Layanan.builder().id("LY-002").nama("Cuci Satuan")
                    .jenis("SATUAN").satuan("buah").tarif(15000).aktif(true).build());
            layananRepo.save(Layanan.builder().id("LY-003").nama("Setrika Saja")
                    .jenis("KILOAN").satuan("kg").tarif(5000).aktif(true).build());
        }
        rapikanDataPelanggan();
    }

    /**
     * Sekali jalan tiap start (aman diulang):
     * 1. Pelanggan yang dulu "dihapus" (soft delete) kini dihapus tuntas beserta pesanannya.
     * 2. Nama & telepon di pesanan disamakan dengan data pelanggan terbaru.
     */
    private void rapikanDataPelanggan() {
        List<Pelanggan> semua = pelangganRepo.findAll();
        Set<String> terhapus = new HashSet<>();
        Map<String, Pelanggan> aktif = new HashMap<>();
        for (Pelanggan p : semua) {
            if (p.isTerhapus()) terhapus.add(p.getId()); else aktif.put(p.getId(), p);
        }
        List<Pesanan> pesanan = pesananRepo.findAll();
        if (!terhapus.isEmpty()) {
            pesananRepo.deleteAll(pesanan.stream().filter(o -> terhapus.contains(o.getPelangganId())).toList());
            pelangganRepo.deleteAllById(terhapus);
        }
        List<Pesanan> perluSinkron = new ArrayList<>();
        for (Pesanan o : pesanan) {
            Pelanggan p = aktif.get(o.getPelangganId());
            if (p == null) continue;
            String tel = Objects.toString(p.getTelepon(), "");
            if (!Objects.equals(p.getNama(), o.getPelangganNama()) || !tel.equals(Objects.toString(o.getPelangganTelepon(), ""))) {
                o.setPelangganNama(p.getNama());
                o.setPelangganTelepon(p.getTelepon());
                perluSinkron.add(o);
            }
        }
        if (!perluSinkron.isEmpty()) pesananRepo.saveAll(perluSinkron);
    }
}
