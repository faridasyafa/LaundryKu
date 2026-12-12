package com.laundryku.backend.model;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;

@Entity @Table(name = "pesanan_status_log")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PesananStatusLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @JsonIgnore
    private Long id;
    private String status;
    private OffsetDateTime waktu;
}
