package com.laundryku.backend.config;
import com.laundryku.backend.model.Layanan;
import com.laundryku.backend.model.User;
import com.laundryku.backend.repository.LayananRepository;
import com.laundryku.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.OffsetDateTime;

@Component @RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepo;
    private final LayananRepository layananRepo;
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
    }
}
