package com.laundryku.backend.model;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "layanan")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Layanan {
    @Id
    private String id; // LY-001
    private String nama;
    private String jenis; // KILOAN | SATUAN
    private String satuan; // kg | buah
    private Integer tarif;
    private boolean aktif;
}
