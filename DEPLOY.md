# Deploy LaundryKu online (gratis)

Tujuannya: asisten praktikum cukup membuka satu link, tanpa perlu clone repo.

| Bagian | Layanan | Keterangan |
| --- | --- | --- |
| Database MySQL | [Aiven](https://aiven.io) (paket Free) | MySQL online |
| Backend Java | [Render](https://render.com) (paket Free, Docker) | Memakai `backend/Dockerfile` |
| Frontend React | [Vercel](https://vercel.com) (paket Hobby) | Memakai folder `frontend/` |

Semua bisa daftar memakai akun GitHub. Kerjakan berurutan: database, lalu backend, lalu frontend.

> Catatan: backend di paket gratis Render akan "tidur" kalau 15 menit tidak dipakai. Saat dibuka pertama kali, tunggu sekitar 1 menit, lalu muat ulang halaman. Sebelum asisten mencoba, buka link-nya sekali supaya backend sudah bangun.

## 1. Database (Aiven)

1. Daftar di aiven.io, lalu **Create service** → pilih **MySQL** → paket **Free**.
2. Tunggu sampai statusnya **Running**.
3. Di halaman service, lihat bagian **Connection information**. Catat: **Host**, **Port**, **User** (biasanya `avnadmin`), dan **Password**.
4. Susun alamat database (`DB_URL`) seperti ini, ganti `HOST` dan `PORT`:

   ```
   jdbc:mysql://HOST:PORT/defaultdb?sslMode=REQUIRED&serverTimezone=UTC
   ```

Tabel tidak perlu dibuat manual. Backend membuatnya sendiri saat pertama jalan, lalu mengisi akun dan layanan contoh.

## 2. Backend (Render)

1. Daftar di render.com dengan akun GitHub, lalu beri akses ke repo `LaundryKu`.
2. **New** → **Web Service** → pilih repo `LaundryKu`.
3. Isi pengaturan:
   - **Language / Runtime**: Docker
   - **Root Directory**: `backend`
   - **Instance Type**: Free
4. Di bagian **Environment Variables**, tambahkan:

   | Key | Value |
   | --- | --- |
   | `DB_URL` | alamat dari langkah 1.4 |
   | `DB_USERNAME` | user dari Aiven (mis. `avnadmin`) |
   | `DB_PASSWORD` | password dari Aiven |
   | `CORS_ORIGINS` | sementara isi `https://*.vercel.app` |
   | `SHOW_SQL` | `false` |

5. Klik **Deploy**. Build pertama bisa 5 sampai 10 menit. Kalau log menulis `Started BackendApplication`, backend sudah jalan.
6. Catat alamat backend di bagian atas halaman, contoh `https://laundryku-backend.onrender.com`.

## 3. Frontend (Vercel)

1. Daftar di vercel.com dengan akun GitHub.
2. **Add New** → **Project** → import repo `LaundryKu`.
3. Pengaturan:
   - **Root Directory**: `frontend` (klik Edit)
   - **Framework Preset**: Vite (biasanya terdeteksi otomatis)
4. Di **Environment Variables**, tambahkan `VITE_API_URL` = alamat backend dari langkah 2.6 (tanpa garis miring di akhir).
5. Klik **Deploy**. Hasilnya link seperti `https://laundryku.vercel.app`. **Link inilah yang diberikan ke asisten.**
6. (Disarankan) Kembali ke Render, ubah `CORS_ORIGINS` menjadi link Vercel persis (mis. `https://laundryku.vercel.app`), lalu simpan. Render akan deploy ulang otomatis.

## Akun untuk dicoba

| Peran | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Petugas | `nadia.petugas` | `petugas123` |

## Kalau ada masalah

- **Login gagal / "server tidak dapat dihubungi"**: backend mungkin sedang tidur. Buka alamat backend di tab lain, tunggu 1 menit, lalu coba lagi.
- **Error CORS di console browser**: cek `CORS_ORIGINS` di Render sama persis dengan link Vercel.
- **Backend gagal konek database**: cek `DB_URL`, user, dan password, dan pastikan ada `sslMode=REQUIRED`.
- Setiap ada push ke `main`, Render dan Vercel otomatis deploy ulang.
