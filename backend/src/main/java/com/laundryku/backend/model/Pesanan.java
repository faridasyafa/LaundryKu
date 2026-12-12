package com.laundryku.backend.model;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;
import java.util.*;

@Entity @Table(name = "pesanan")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Pesanan {
    @Id
    private String id; // PJ-00001
    private String pelangganId;
    private String pelangganNama;
    private String pelangganTelepon;
    private OffsetDateTime tanggalMasuk;
    private String petugasNama;
    private String status; // DITERIMA | DIPROSES | SELESAI | DIAMBIL
    private String statusPembayaran; // BELUM_LUNAS | LUNAS
    private Integer total;

    private Integer bayarNominal;
    private Integer bayarKembalian;
    private OffsetDateTime bayarWaktu;
    private String bayarPetugasNama;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "pesanan_id")
    @Builder.Default
    private List<PesananItem> items = new ArrayList<>();

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "pesanan_id")
    @OrderBy("id ASC")
    @Builder.Default
    private List<PesananStatusLog> riwayatStatus = new ArrayList<>();

    @JsonProperty("pembayaran")
    public Map<String, Object> getPembayaran() {
        if (!"LUNAS".equals(statusPembayaran) || bayarWaktu == null) return null;
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nominal", bayarNominal);
        m.put("kembalian", bayarKembalian);
        m.put("waktu", bayarWaktu);
        m.put("petugasNama", bayarPetugasNama);
        return m;
    }
}
