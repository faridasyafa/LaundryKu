package com.laundryku.backend.repository;
import com.laundryku.backend.model.Pelanggan;
import org.springframework.data.jpa.repository.JpaRepository;
public interface PelangganRepository extends JpaRepository<Pelanggan, String> {}
