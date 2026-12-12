# LaundryKu

Aplikasi manajemen laundry — Tugas Besar PBO.

| Folder | Isi |
| :--- | :--- |
| [`frontend/`](frontend/) | Web app React + Vite (semua layar S01–S15 sesuai Figma). Lihat [frontend/README.md](frontend/README.md). |
| [`backend/`](backend/) | Backend Java / Spring Boot + MySQL (`laundryku_db`). Kontrak API: [frontend/API_CONTRACT.md](frontend/API_CONTRACT.md). |

## Menjalankan backend

```bash
cd backend
./mvnw spring-boot:run
```

Pastikan database MySQL (`laundryku_db`) aktif di port `3306` sebelum menjalankan server backend (`http://localhost:8081`).

## Menjalankan frontend

```bash
cd frontend
npm install
npm run dev
```

Akun Admin `admin` / `admin123`, Petugas `nadia.petugas` / `Laundryku2026`.
