package com.laundryku.backend.model;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;
@Entity @Table(name = "users")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nama;
    @Column(unique = true, nullable = false)
    private String username;
    @JsonIgnore @Column(nullable = false)
    private String password;
    private String role;
    private boolean aktif;
    private OffsetDateTime dibuat;
}
