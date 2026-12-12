package com.laundryku.backend.model;
import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;
@Entity @Table(name = "sesi")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Sesi {
    @Id
    private String token;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "user_id", nullable = false)
    private User user;
    private OffsetDateTime expiresAt;
}
