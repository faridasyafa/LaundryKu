package com.laundryku.backend.model;
import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;

/** Catatan aktivitas user (login, tambah/hapus pelanggan, pembayaran, dll). */
@Entity @Table(name = "aktivitas_log")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AktivitasLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private OffsetDateTime waktu;
    private Long userId;
    private String userNama;
    private String userRole;
    /** Kategori singkat, mis. LOGIN, PELANGGAN_TAMBAH, PEMBAYARAN. */
    private String aksi;
    @Column(length = 500)
    private String keterangan;
}
