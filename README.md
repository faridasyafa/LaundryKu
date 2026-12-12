# LaundryKu

Aplikasi manajemen laundry — Tugas Besar PBO.

| Folder | Isi |
| :--- | :--- |
| [`frontend/`](frontend/) | Web app React + Vite (semua layar S01–S15 sesuai Figma). Lihat [frontend/README.md](frontend/README.md). |
| [`backend/`](backend/) | Backend Java / Spring Boot + MySQL (`laundryku_db`). Kontrak API: [frontend/API_CONTRACT.md](frontend/API_CONTRACT.md). |

## Versi online

Panduan supaya aplikasi bisa dibuka lewat link (tanpa clone repo): [DEPLOY.md](DEPLOY.md).

## Yang perlu di-install

- **XAMPP** (untuk MySQL)
- **JDK 25** (cek dengan `java -version`)
- **Node.js** versi LTS (untuk frontend)

## Cara menjalankan (urut)

### 1. Nyalakan MySQL (XAMPP)

1. Buka **XAMPP Control Panel**, klik **Start** pada **MySQL** (port `3306`).
2. Database `laundryku_db` dibuat otomatis oleh backend. User `root` tanpa password (default XAMPP).
   Kalau MySQL kamu pakai password, ubah `spring.datasource.password` di
   [`backend/src/main/resources/application.properties`](backend/src/main/resources/application.properties).

### 2. Jalankan backend (port 8081)

```bash
cd backend
./mvnw spring-boot:run      # Windows: mvnw.cmd spring-boot:run
```

Backend jalan di `http://localhost:8081`. Saat pertama kali jalan, backend otomatis mengisi:
- akun **Admin** dan **Petugas** (lihat tabel di bawah),
- layanan default: `LY-001` Cuci + Setrika (Rp7.000/kg), `LY-002` Cuci Satuan (Rp15.000/buah), `LY-003` Setrika Saja (Rp5.000/kg).

### 3. Jalankan frontend

```bash
cd frontend
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev
```

Isi `.env` sudah mengarah ke backend: `VITE_API_URL=http://localhost:8081`.
Buka `http://localhost:5173`. Setelah mengubah `.env`, jalankan ulang `npm run dev`.

> Mau coba tanpa backend? Kosongkan `VITE_API_URL=` di `.env`, aplikasi pakai mode demo (data di browser).

## Akun login

| Role | Username | Password |
| :--- | :--- | :--- |
| Admin | `admin` | `admin123` |
| Petugas | `nadia.petugas` | `petugas123` |
