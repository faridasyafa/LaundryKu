# LaundryKu — Frontend

Frontend aplikasi manajemen laundry **LaundryKu** (Tugas Besar PBO).
Dibangun dari desain Figma tim (halaman *Design System*, *LaundryKu – Screens*, *States & Validation*).

- **Stack:** React 19 + Vite, React Router, ikon `lucide-react`, font Inter. CSS biasa dengan design token (tanpa framework CSS).
- **Backend:** Java (disarankan Spring Boot). Frontend sudah punya lapisan API yang tinggal diarahkan ke REST backend.
- **Logo:** memakai **logo final** (`ikon last.png`, mesin cuci + 3 gelembung). Beberapa frame Figma (mis. S15) masih memakai logo lama — itu sengaja **tidak** dipakai.

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil produksi di folder dist/
```

Tanpa backend, aplikasi otomatis memakai **mode demo (mock)**: data disimpan di `localStorage` browser.

| Role    | Username        | Password        |
|---------|-----------------|-----------------|
| Admin   | `admin`         | `admin123`      |
| Petugas | `nadia.petugas` | `Laundryku2026` |
| Nonaktif (uji "Akun tidak aktif") | `ayu.petugas` | `Laundryku2026` |

Tips demo:
- Reset data contoh: buka DevTools → Console → `localStorage.removeItem('laundryku.db.v1')` lalu refresh.
- Uji state **error server / "Coba lagi"**: `localStorage.setItem('laundryku.simulasiError','1')` (hapus key itu untuk mematikan).
- Uji **sesi berakhir**: set `VITE_SESSION_MINUTES=1` di `.env`, diam 1 menit, lalu klik menu apa pun.

## Menyambungkan ke backend Java

1. Salin `.env.example` menjadi `.env`, isi `VITE_API_URL=http://localhost:8080`.
2. Backend mengikuti kontrak di **[API_CONTRACT.md](./API_CONTRACT.md)** (endpoint, bentuk JSON, kode error).
3. Aktifkan CORS untuk `http://localhost:5173` di Spring Boot (lihat contoh di API_CONTRACT.md).
4. Jalankan ulang `npm run dev`. Semua halaman otomatis memakai API asli (`src/api/http.js`).

## Struktur folder

```
src/
  api/            index.js (pilih mock/http), http.js (REST), mock/ (data contoh), session.js, errors.js
  assets/         logo.png (logo final), logo-sidebar.png (versi sidebar gelap), login-hero.jpg
  components/
    ui/           Button, TextField, PasswordField, Select, Badge, Alert, Card, KpiCard,
                  Modal, ConfirmDialog, EmptyState, Skeleton, Pagination, SearchInput
    layout/       AppLayout (Sidebar Admin/Petugas, Topbar, menu user)
  context/        AuthContext (login, logout, sesi, role), ToastContext
  pages/          semua layar S01–S15
  styles/app.css  design token (warna, radius, tipografi) + komponen
  utils/          format Rupiah/tanggal, hooks
```

## Peta layar (Figma → kode)

| Figma | Route | File |
|---|---|---|
| S01 Login | `/login` | `pages/Login.jsx` |
| S02 Dashboard Admin / S03 Dashboard Petugas | `/dashboard` | `pages/Dashboard.jsx` (isi beda per role) |
| S04 Data Pelanggan | `/pelanggan` | `pages/Customers.jsx` |
| S05 Tambah / Edit Pelanggan | `/pelanggan/baru`, `/pelanggan/:id/edit` | `pages/CustomerForm.jsx` |
| S06 Layanan & Tarif (Admin) | `/layanan` | `pages/Services.jsx` |
| S07 Pilih Pelanggan | `/pesanan/baru` | `pages/OrderNew.jsx` |
| S08 Rincian Layanan | `/pesanan/baru/layanan` | `pages/OrderNew.jsx` |
| S09 Review & Simpan | `/pesanan/baru/review` | `pages/OrderNew.jsx` |
| S10 Daftar Pesanan | `/pesanan` | `pages/Orders.jsx` |
| S11 Detail Pesanan | `/pesanan/:id` | `pages/OrderDetail.jsx` |
| S12 Pembayaran | `/pembayaran?pesanan=PJ-…` | `pages/Payment.jsx` |
| S13 Riwayat Transaksi | `/riwayat` | `pages/History.jsx` |
| S14 Manajemen User (Admin) | `/users` | `pages/Users.jsx` |
| S15 Akses & Sesi | `/sesi-berakhir`, `/akses-ditolak`, 404 | `pages/Access.jsx` |

## State & validasi yang sudah ada (sesuai "States & Validation")

- **Login:** wajib diisi, username/password salah, akun nonaktif, loading "Memproses…", error server + "Coba lagi", toggle lihat password.
- **Dashboard:** skeleton, kosong, gagal dimuat + coba lagi, normal.
- **Pelanggan:** kosong, pencarian, tidak ditemukan, nama wajib, format telepon, data serupa (duplikat) → peringatan dulu, menyimpan, tersimpan, keluar tanpa menyimpan (konfirmasi), error server.
- **Layanan:** kosong, modal tambah/edit, tarif harus > Rp0, nonaktif/aktifkan kembali, tersimpan (toast).
- **Buat pesanan:** wajib pilih 1 pelanggan, tambah pelanggan baru dari alur pesanan, berat kg harus angka positif (boleh desimal "2,5"), jumlah satuan bilangan bulat, layanan duplikat, minimal 1 rincian, hapus rincian (konfirmasi), menyimpan, cegah kirim ganda, berhasil, gagal.
- **Pesanan:** filter status & tanggal, reset filter, tidak ditemukan, alur status berurutan **Diterima → Diproses → Selesai → Diambil** dengan dialog konfirmasi; **Diambil hanya jika Selesai + Lunas**.
- **Pembayaran:** nominal kosong, kurang (hitung kekurangan), kembalian otomatis, tombol cepat (uang pas / pembulatan), memproses, berhasil, sudah lunas (tidak bisa bayar dua kali).
- **User:** tambah Petugas, username duplikat, password minimal 8, nonaktifkan (konfirmasi), aktifkan kembali, tidak bisa menonaktifkan akun sendiri.
- **Akses & sesi:** halaman khusus Admin dilindungi (Petugas → "Anda tidak memiliki akses"), sesi kedaluwarsa → "Sesi berakhir", 404.
- **Responsif:** sidebar jadi drawer di tablet/HP (tombol ☰).
