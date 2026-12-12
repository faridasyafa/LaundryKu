package com.laundryku.backend.model;
import jakarta.persistence.*;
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
}
