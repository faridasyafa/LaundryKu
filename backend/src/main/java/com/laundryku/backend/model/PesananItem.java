package com.laundryku.backend.model;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "pesanan_items")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PesananItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @JsonIgnore
    private Long rowId;
    private String layananId;
    private String nama;
    private String jenis;
    private String satuan;
    private Double kuantitas;
    private Integer tarif;
    private Integer subtotal;
}
