# Kontrak API LaundryKu (untuk tim backend Java)

Frontend memanggil endpoint di bawah ini bila `VITE_API_URL` diisi (lihat `src/api/http.js`).
Mode mock (`src/api/mock/index.js`) meniru perilaku yang sama, jadi bisa dijadikan acuan logika.

## Aturan umum

- JSON, nama field **camelCase**. Tanggal/waktu: string ISO-8601 (mis. `2026-12-04T09:45:00+07:00`).
- Uang dalam **Rupiah bulat** (`long`/`int`), contoh `51000`.
- **Autentikasi:** setelah login, frontend mengirim header `Authorization: Bearer <token>` di setiap request.
  (Boleh JWT atau token sesi acak yang disimpan di tabel `sesi` — yang penting backend memvalidasi & punya masa berlaku.)
- **401** → frontend menampilkan halaman *Sesi berakhir*. **403** → *Anda tidak memiliki akses*.
- Bentuk body error (status 4xx):

```json
{ "code": "VALIDATION", "message": "Nama pelanggan wajib diisi.", "fields": { "nama": "Nama pelanggan wajib diisi." } }
```

| code | HTTP | Kapan |
|---|---|---|
| `VALIDATION` | 400 | input tidak valid (`fields` berisi pesan per field) |
| `INVALID_CREDENTIALS` | 401 | login: username/password salah |
| `ACCOUNT_INACTIVE` | 403 | login: akun nonaktif |
| `SESSION_EXPIRED` | 401 | token tidak ada/kedaluwarsa |
| `FORBIDDEN` | 403 | role tidak berhak |
| `NOT_FOUND` | 404 | data tidak ada |
| `DUPLICATE` | 409 | username sudah dipakai |
| `INVALID_TRANSITION` | 409 | status tidak berurutan / ambil sebelum Selesai+Lunas |
| `ALREADY_PAID` | 409 | pesanan sudah lunas |
| `INSUFFICIENT_PAYMENT` | 400 | nominal < total |
| (5xx) | 500 | apa pun → frontend tampilkan "Terjadi kendala… Coba lagi" |

Respons daftar ber-halaman: `{ "items": [...], "total": 25, "page": 1, "size": 5 }` (page mulai dari 1).

## Model

```jsonc
// User
{ "id": 2, "nama": "Nadia Putri", "username": "nadia.petugas", "role": "PETUGAS", "aktif": true, "dibuat": "..." }   // role: ADMIN | PETUGAS
// Pelanggan
{ "id": "PL-001", "nama": "Budi Santoso", "telepon": "0812-3456-7890", "jumlahPesanan": 8 }
// Layanan
{ "id": "LY-001", "nama": "Cuci + Setrika", "jenis": "KILOAN", "satuan": "kg", "tarif": 7000, "aktif": true }  // jenis: KILOAN|SATUAN, satuan: kg|buah
// Pesanan
{
  "id": "PJ-00124", "pelangganId": "PL-001", "pelangganNama": "Budi Santoso", "pelangganTelepon": "0812-3456-7890",
  "tanggalMasuk": "...", "petugasNama": "Nadia Putri",
  "status": "DIPROSES",                 // DITERIMA | DIPROSES | SELESAI | DIAMBIL
  "statusPembayaran": "BELUM_LUNAS",    // BELUM_LUNAS | LUNAS
  "items": [ { "layananId": "LY-001", "nama": "Cuci + Setrika", "jenis": "KILOAN", "satuan": "kg", "kuantitas": 3, "tarif": 7000, "subtotal": 21000 } ],
  "total": 51000,
  "riwayatStatus": [ { "status": "DITERIMA", "waktu": "..." }, { "status": "DIPROSES", "waktu": "..." } ],
  "pembayaran": null                    // atau { "nominal": 60000, "kembalian": 9000, "waktu": "...", "petugasNama": "Nadia Putri" }
}
```

> Penting: `items[].nama` dan `items[].tarif` **disalin** saat pesanan dibuat (snapshot). Perubahan tarif layanan
> tidak boleh mengubah pesanan lama.

## Endpoint

| Method | Path | Role | Body / Query | Respons |
|---|---|---|---|---|
| POST | `/api/auth/login` | publik | `{username, password}` | `{token, user, expiresAt}` |
| POST | `/api/auth/logout` | login | – | `{ok:true}` (hapus/nonaktifkan token) |
| GET | `/api/auth/me` | login | – | `User` |
| GET | `/api/dashboard/ringkasan` | login | – | `{pesananHariIni, diterima, diproses, selesai, belumLunas, terbaru: Pesanan[4], pekerjaan: Pesanan[4]}` |
| GET | `/api/pelanggan` | login | `q, page, size` | page of `Pelanggan` (cari nama/telepon/ID) |
| GET | `/api/pelanggan/{id}` | login | – | `Pelanggan` |
| GET | `/api/pelanggan/cek-duplikat` | login | `nama, telepon, exceptId` | `Pelanggan[]` yang nama sama / telepon sama |
| POST | `/api/pelanggan` | login | `{nama, telepon}` | `Pelanggan` (ID dibuat server, format `PL-xxx`) |
| PUT | `/api/pelanggan/{id}` | login | `{nama, telepon}` | `Pelanggan`. Nama/telepon baru ikut diperbarui di semua pesanan pelanggan itu |
| DELETE | `/api/pelanggan/{id}` | ADMIN | – | `{ok, pesananDihapus}`. Hapus permanen pelanggan + semua pesanannya. `409 HAS_ACTIVE_ORDERS` bila masih ada pesanan belum Diambil |

Telepon unik: POST/PUT pelanggan dengan nomor yang sudah dipakai pelanggan lain ditolak `409 DUPLICATE` dengan `fields: {telepon, pelangganId, pelangganNama}`. Nama sama boleh (frontend minta konfirmasi).
| GET | `/api/layanan` | login | `aktif` (opsional, true/false) | `Layanan[]` |
| POST | `/api/layanan` | ADMIN | `{nama, jenis, tarif}` | `Layanan` (tarif > 0) |
| PUT | `/api/layanan/{id}` | ADMIN | `{nama, jenis, tarif, aktif}` | `Layanan` |
| GET | `/api/pesanan` | login | `q, status, tanggal (yyyy-MM-dd), page, size` | page of `Pesanan`, terbaru dulu |
| GET | `/api/pesanan/belum-lunas` | login | – | `Pesanan[]` |
| GET | `/api/pesanan/{id}` | login | – | `Pesanan` |
| POST | `/api/pesanan` | login | `{pelangganId, items:[{layananId, kuantitas}]}` | `Pesanan` (status awal `DITERIMA`, `petugasNama` = user login) |
| PATCH | `/api/pesanan/{id}/status` | login | `{status}` | `Pesanan` — hanya ke tahap berikutnya; `DIAMBIL` wajib `SELESAI` + `LUNAS` |
| POST | `/api/pesanan/{id}/pembayaran` | login | `{nominal}` | `Pesanan` — sekali saja, tunai, nominal ≥ total |
| GET | `/api/transaksi` | login | `q, filter (DIAMBIL/BELUM_DIAMBIL), tanggal, page, size` | page of `Pesanan` yang `LUNAS`, urut waktu bayar |
| GET | `/api/users` | ADMIN | `q, page, size` | page of `User` (tanpa password) |
| POST | `/api/users` | ADMIN | `{nama, username, password, role}` | `User` (username unik, password ≥ 8, simpan **hash** BCrypt) |
| PUT | `/api/users/{id}` | ADMIN | `{nama, username, role, password?}` | `User` |
| PATCH | `/api/users/{id}/status` | ADMIN | `{aktif}` | `User` (tidak boleh menonaktifkan diri sendiri) |
| DELETE | `/api/users/{id}` | ADMIN | – | `{ok}`. Hapus permanen + sesi login-nya. Tidak boleh menghapus diri sendiri |
| GET | `/api/aktivitas` | ADMIN | `q, kategori, tanggal, page, size` | page of `{id, waktu, userNama, userRole, aksi, keterangan}` (terbaru dulu). `kategori` = awalan aksi: LOGIN, PELANGGAN, PESANAN, PEMBAYARAN, LAYANAN, USER |

Validasi kuantitas: `KILOAN` angka > 0 (boleh desimal), `SATUAN` bilangan bulat > 0.

## Contoh singkat Spring Boot

```java
// CORS untuk Vite dev server
@Configuration
public class WebConfig implements WebMvcConfigurer {
  @Override public void addCorsMappings(CorsRegistry r) {
    r.addMapping("/api/**").allowedOrigins("http://localhost:5173")
     .allowedMethods("GET","POST","PUT","PATCH","DELETE","OPTIONS").allowedHeaders("*");
  }
}

// Format error seragam
public record ApiError(String code, String message, Map<String,String> fields) {}

@RestControllerAdvice
public class ErrorHandler {
  @ExceptionHandler(BusinessException.class)
  ResponseEntity<ApiError> handle(BusinessException e) {
    return ResponseEntity.status(e.getStatus()).body(new ApiError(e.getCode(), e.getMessage(), e.getFields()));
  }
}
```

Saran tabel database: `users`, `sesi` (token, user_id, expires_at), `pelanggan`, `layanan`, `pesanan`,
`pesanan_item` (snapshot nama & tarif), `riwayat_status`, `pembayaran`.
