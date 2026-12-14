package com.laundryku.backend.service;
import com.laundryku.backend.model.AktivitasLog;
import com.laundryku.backend.model.User;
import com.laundryku.backend.repository.AktivitasLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.OffsetDateTime;

@Service @RequiredArgsConstructor
public class AktivitasService {
    private final AktivitasLogRepository repo;

    public void catat(User user, String aksi, String keterangan) {
        repo.save(AktivitasLog.builder()
                .waktu(OffsetDateTime.now())
                .userId(user == null ? null : user.getId())
                .userNama(user == null ? "-" : user.getNama())
                .userRole(user == null ? null : user.getRole())
                .aksi(aksi)
                .keterangan(keterangan)
                .build());
    }
}
