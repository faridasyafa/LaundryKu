package com.laundryku.backend.model;
import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import java.time.OffsetDateTime;

@Entity @Table(name = "pelanggan")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Pelanggan {
    @Id
    private String id; // PL-001
    private String nama;
    private String telepon;
    private OffsetDateTime dibuat;
    /** Soft delete: data pelanggan disembunyikan, riwayat pesanan tetap utuh. */
    @JsonIgnore
    private Boolean dihapus;

    @JsonIgnore
    public boolean isTerhapus() { return Boolean.TRUE.equals(dihapus); }
}
