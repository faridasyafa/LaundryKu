/**
 * Implementasi API tiruan (mock) yang menyimpan data di localStorage.
 * Perilakunya meniru kontrak REST di API_CONTRACT.md supaya frontend bisa
 * dipakai sebelum backend Java selesai. Ganti ke backend asli dengan VITE_API_URL.
 *
 * Simulasi error server (untuk demo state "Coba lagi"):
 *   localStorage.setItem('laundryku.simulasiError', '1')   // aktifkan
 *   localStorage.removeItem('laundryku.simulasiError')     // matikan
 */
import { ApiError, ERR, SERVER_MESSAGE } from '../errors';
import { getSession, setSession, isExpired, touchSession, emitSessionExpired, emitForbidden, IDLE_MINUTES } from '../session';
import { buildSeed } from './seed';
import { toDateKey } from '../../utils/format';

const DB_KEY = 'laundryku.db.v2';
const STATUS_FLOW = ['DITERIMA', 'DIPROSES', 'SELESAI', 'DIAMBIL'];

function load() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      db.aktivitas ||= [];
      return db;
    }
  } catch { /* abaikan */ }
  const seed = buildSeed();
  localStorage.setItem(DB_KEY, JSON.stringify(seed));
  return seed;
}
function save(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}
export function resetMockDb() {
  localStorage.removeItem(DB_KEY);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (x) => JSON.parse(JSON.stringify(x));

/** Bungkus setiap endpoint: latensi, simulasi error, cek sesi & role. */
async function call(fn, { auth = true, roles = null, delay = 450 } = {}) {
  await wait(delay + Math.random() * 250);
  if (localStorage.getItem('laundryku.simulasiError') === '1') {
    throw new ApiError(ERR.SERVER, SERVER_MESSAGE, { status: 500 });
  }
  let me = null;
  if (auth) {
    const s = getSession();
    if (!s || isExpired(s)) {
      setSession(null);
      emitSessionExpired();
      throw new ApiError(ERR.SESSION_EXPIRED, 'Sesi kamu telah berakhir. Silakan login kembali.', { status: 401 });
    }
    me = s.user;
    if (roles && !roles.includes(me.role)) {
      emitForbidden();
      throw new ApiError(ERR.FORBIDDEN, 'Kamu tidak memiliki akses ke halaman ini.', { status: 403 });
    }
  }
  const db = load();
  const result = fn(db, me);
  save(db);
  if (auth) touchSession();
  return clone(result);
}

function paginate(list, page = 1, size = 5) {
  const total = list.length;
  const p = Math.max(1, Number(page) || 1);
  return { items: list.slice((p - 1) * size, p * size), total, page: p, size };
}
const norm = (s) => String(s ?? '').toLowerCase().trim();
const digits = (s) => String(s ?? '').replace(/\D/g, '');
function matches(q, ...fields) {
  const nq = norm(q);
  if (!nq) return true;
  const dq = digits(q);
  return fields.some((f) => norm(f).includes(nq) || (dq.length >= 3 && digits(f).includes(dq)));
}
function publicUser(u) {
  const { password: _pw, ...rest } = u;
  return rest;
}
function countOrders(db, pid) {
  return db.pesanan.filter((o) => o.pelangganId === pid).length;
}
const rp = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
/** Catat aktivitas user (ditampilkan di halaman Log Aktivitas). */
function log(db, user, aksi, keterangan) {
  db.aktivitas ||= [];
  const id = (db.aktivitas[0]?.id || 0) + 1;
  db.aktivitas.unshift({ id, waktu: new Date().toISOString(), userId: user?.id ?? null, userNama: user?.nama || '-', userRole: user?.role || null, aksi, keterangan });
  if (db.aktivitas.length > 500) db.aktivitas.length = 500;
}
const sortDesc = (a, b) => new Date(b.tanggalMasuk) - new Date(a.tanggalMasuk) || b.id.localeCompare(a.id);

/* ===================== AUTH ===================== */
export const auth = {
  login: ({ username, password }) =>
    call(
      (db) => {
        const u = db.users.find((x) => x.username === norm(username));
        if (!u || u.password !== password) {
          log(db, null, 'LOGIN_GAGAL', `Percobaan login gagal untuk username "${username}".`);
          save(db);
          throw new ApiError(ERR.INVALID_CREDENTIALS, 'Username atau password yang kamu masukkan salah. Silakan periksa kembali.', { status: 401 });
        }
        if (!u.aktif) {
          log(db, u, 'LOGIN_GAGAL', 'Akun nonaktif mencoba login.');
          save(db);
          throw new ApiError(ERR.ACCOUNT_INACTIVE, 'Akun tidak aktif. Hubungi administrator.', { status: 403 });
        }
        log(db, u, 'LOGIN', 'Masuk ke aplikasi.');
        const session = {
          token: 'mock-' + Math.random().toString(36).slice(2),
          user: publicUser(u),
          expiresAt: new Date(Date.now() + IDLE_MINUTES * 60_000).toISOString(),
        };
        return session;
      },
      { auth: false, delay: 800 },
    ),
  logout: () =>
    call(
      (db) => {
        const s = getSession();
        if (s?.user) log(db, s.user, 'LOGOUT', 'Keluar dari aplikasi.');
        return { ok: true };
      },
      { auth: false, delay: 150 },
    ),
  me: () => call((db, me) => publicUser(db.users.find((u) => u.id === me.id))),
};

/* ===================== DASHBOARD ===================== */
export const dashboard = {
  ringkasan: () =>
    call((db) => {
      const today = toDateKey(new Date());
      const hariIni = db.pesanan.filter((o) => toDateKey(o.tanggalMasuk) === today);
      const c = (st) => db.pesanan.filter((o) => o.status === st).length;
      return {
        pesananHariIni: hariIni.length,
        diterima: c('DITERIMA'),
        diproses: c('DIPROSES'),
        selesai: c('SELESAI'),
        belumLunas: db.pesanan.filter((o) => o.statusPembayaran === 'BELUM_LUNAS' && o.status !== 'DIAMBIL').length,
        terbaru: [...db.pesanan].sort(sortDesc).slice(0, 4),
        pekerjaan: [...db.pesanan].filter((o) => o.status !== 'DIAMBIL').sort(sortDesc).slice(0, 4),
      };
    }),
};

/* ===================== PELANGGAN ===================== */
function validatePelanggan(db, data, id) {
  const fields = {};
  if (!norm(data.nama)) fields.nama = 'Nama pelanggan wajib diisi.';
  else if (data.nama.trim().length < 2) fields.nama = 'Nama minimal 2 karakter.';
  if (data.telepon && !/^0\d{9,13}$/.test(digits(data.telepon))) fields.telepon = 'Nomor telepon tidak valid. Contoh: 0812-3456-7890.';
  if (Object.keys(fields).length) throw new ApiError(ERR.VALIDATION, Object.values(fields)[0], { fields });
  const d = digits(data.telepon);
  const same = d && aktifPelanggan(db).find((p) => p.id !== id && digits(p.telepon) === d);
  if (same) {
    const msg = `Nomor ${same.telepon} sudah terdaftar atas nama ${same.nama} (${same.id}).`;
    throw new ApiError(ERR.DUPLICATE, msg, { status: 409, fields: { telepon: msg, pelangganId: same.id, pelangganNama: same.nama } });
  }
}
const aktifPelanggan = (db) => db.pelanggan.filter((p) => !p.dihapus);
export const pelanggan = {
  list: ({ q = '', page = 1, size = 5 } = {}) =>
    call((db) => {
      const list = aktifPelanggan(db)
        .filter((p) => matches(q, p.nama, p.telepon, p.id))
        .map((p) => ({ ...p, jumlahPesanan: countOrders(db, p.id) }));
      return paginate(list, page, size);
    }),
  get: (id) =>
    call((db) => {
      const p = aktifPelanggan(db).find((x) => x.id === id);
      if (!p) throw new ApiError(ERR.NOT_FOUND, 'Pelanggan tidak ditemukan.', { status: 404 });
      return { ...p, jumlahPesanan: countOrders(db, p.id) };
    }),
  cekDuplikat: ({ nama, telepon, exceptId }) =>
    call(
      (db) =>
        aktifPelanggan(db).filter(
          (p) => p.id !== exceptId && ((digits(telepon) && digits(p.telepon) === digits(telepon)) || (norm(nama) && norm(p.nama) === norm(nama))),
        ),
      { delay: 200 },
    ),
  create: (data) =>
    call((db, me) => {
      validatePelanggan(db, data);
      db.seq.pelanggan += 1;
      const p = { id: `PL-${String(db.seq.pelanggan).padStart(3, '0')}`, nama: data.nama.trim(), telepon: (data.telepon || '').trim(), dibuat: new Date().toISOString() };
      db.pelanggan.push(p);
      log(db, me, 'PELANGGAN_TAMBAH', `Menambah pelanggan ${p.id} · ${p.nama}${p.telepon ? ' · ' + p.telepon : ''}.`);
      return { ...p, jumlahPesanan: 0 };
    }),
  update: (id, data) =>
    call((db, me) => {
      validatePelanggan(db, data, id);
      const p = aktifPelanggan(db).find((x) => x.id === id);
      if (!p) throw new ApiError(ERR.NOT_FOUND, 'Pelanggan tidak ditemukan.', { status: 404 });
      const lama = { nama: p.nama, telepon: p.telepon || '' };
      p.nama = data.nama.trim();
      p.telepon = (data.telepon || '').trim();
      // Sinkronkan ke pesanan supaya Dashboard, Pesanan, dan Riwayat menampilkan nama terbaru.
      db.pesanan.forEach((o) => {
        if (o.pelangganId === id) {
          o.pelangganNama = p.nama;
          o.pelangganTelepon = p.telepon;
        }
      });
      const ubah = [];
      if (lama.nama !== p.nama) ubah.push(`nama "${lama.nama}" → "${p.nama}"`);
      if (lama.telepon !== p.telepon) ubah.push(`telepon ${lama.telepon || '-'} → ${p.telepon || '-'}`);
      log(db, me, 'PELANGGAN_EDIT', `Mengubah pelanggan ${id}${ubah.length ? ': ' + ubah.join(', ') : ' (tanpa perubahan)'}.`);
      return { ...p, jumlahPesanan: countOrders(db, p.id) };
    }),
  remove: (id) =>
    call(
      (db, me) => {
        const p = aktifPelanggan(db).find((x) => x.id === id);
        if (!p) throw new ApiError(ERR.NOT_FOUND, 'Pelanggan tidak ditemukan.', { status: 404 });
        const aktif = db.pesanan.filter((o) => o.pelangganId === id && o.status !== 'DIAMBIL').length;
        if (aktif) {
          throw new ApiError(ERR.HAS_ACTIVE_ORDERS, `${p.nama} masih punya ${aktif} pesanan yang belum diambil. Selesaikan dulu sebelum menghapus.`, { status: 409 });
        }
        // Hapus tuntas: pelanggan + semua pesanan & pembayarannya.
        const milik = db.pesanan.filter((o) => o.pelangganId === id);
        db.pesanan = db.pesanan.filter((o) => o.pelangganId !== id);
        db.pelanggan = db.pelanggan.filter((x) => x.id !== id);
        log(db, me, 'PELANGGAN_HAPUS', `Menghapus pelanggan ${id} · ${p.nama}${milik.length ? ` beserta ${milik.length} pesanan (${milik.map((o) => o.id).join(', ')})` : ''}.`);
        return { ok: true, id, pesananDihapus: milik.length };
      },
      { roles: ['ADMIN'] },
    ),
};

/* ===================== LAYANAN ===================== */
function validateLayanan(data) {
  const fields = {};
  if (!norm(data.nama)) fields.nama = 'Nama layanan wajib diisi.';
  if (!['KILOAN', 'SATUAN'].includes(data.jenis)) fields.jenis = 'Pilih jenis layanan.';
  if (!(Number(data.tarif) > 0)) fields.tarif = 'Tarif wajib lebih besar dari Rp0.';
  if (Object.keys(fields).length) throw new ApiError(ERR.VALIDATION, Object.values(fields)[0], { fields });
}
export const layanan = {
  list: ({ aktif } = {}) =>
    call((db) => db.layanan.filter((l) => (aktif === undefined ? true : l.aktif === aktif))),
  create: (data) =>
    call(
      (db, me) => {
        validateLayanan(data);
        db.seq.layanan += 1;
        const l = {
          id: `LY-${String(db.seq.layanan).padStart(3, '0')}`,
          nama: data.nama.trim(),
          jenis: data.jenis,
          satuan: data.jenis === 'KILOAN' ? 'kg' : 'buah',
          tarif: Number(data.tarif),
          aktif: true,
        };
        db.layanan.push(l);
        log(db, me, 'LAYANAN_TAMBAH', `Menambah layanan ${l.id} · ${l.nama} · ${rp(l.tarif)}/${l.satuan}.`);
        return l;
      },
      { roles: ['ADMIN'] },
    ),
  update: (id, data) =>
    call(
      (db, me) => {
        const l = db.layanan.find((x) => x.id === id);
        if (!l) throw new ApiError(ERR.NOT_FOUND, 'Layanan tidak ditemukan.', { status: 404 });
        const next = { ...l, ...data };
        validateLayanan(next);
        Object.assign(l, { nama: next.nama.trim(), jenis: next.jenis, satuan: next.jenis === 'KILOAN' ? 'kg' : 'buah', tarif: Number(next.tarif), aktif: !!next.aktif });
        log(db, me, 'LAYANAN_EDIT', `Mengubah layanan ${l.id} · ${l.nama} · ${rp(l.tarif)}/${l.satuan}${l.aktif ? '' : ' · nonaktif'}.`);
        return l;
      },
      { roles: ['ADMIN'] },
    ),
};

/* ===================== PESANAN ===================== */
export const pesanan = {
  list: ({ q = '', status = '', tanggal = '', page = 1, size = 4 } = {}) =>
    call((db) => {
      const list = [...db.pesanan]
        .filter((o) => matches(q, o.id, o.pelangganNama, o.pelangganTelepon))
        .filter((o) => !status || o.status === status)
        .filter((o) => !tanggal || toDateKey(o.tanggalMasuk) === tanggal)
        .sort(sortDesc);
      return paginate(list, page, size);
    }),
  belumLunas: () =>
    call((db) => db.pesanan.filter((o) => o.statusPembayaran === 'BELUM_LUNAS').sort(sortDesc)),
  get: (id) =>
    call((db) => {
      const o = db.pesanan.find((x) => x.id === id);
      if (!o) throw new ApiError(ERR.NOT_FOUND, 'Pesanan tidak ditemukan.', { status: 404 });
      return o;
    }),
  create: ({ pelangganId, items }) =>
    call(
      (db, me) => {
        const p = aktifPelanggan(db).find((x) => x.id === pelangganId);
        if (!p) throw new ApiError(ERR.VALIDATION, 'Pilih pelanggan terdaftar untuk melanjutkan.');
        if (!items?.length) throw new ApiError(ERR.VALIDATION, 'Minimal 1 rincian layanan diperlukan.');
        const its = items.map((it) => {
          const l = db.layanan.find((x) => x.id === it.layananId && x.aktif);
          if (!l) throw new ApiError(ERR.VALIDATION, 'Layanan tidak aktif atau tidak ditemukan.');
          const q = Number(it.kuantitas);
          if (!(q > 0) || (l.jenis === 'SATUAN' && !Number.isInteger(q))) throw new ApiError(ERR.VALIDATION, 'Kuantitas tidak valid.');
          return { layananId: l.id, nama: l.nama, jenis: l.jenis, satuan: l.satuan, kuantitas: q, tarif: l.tarif, subtotal: Math.round(q * l.tarif) };
        });
        db.seq.pesanan += 1;
        const now = new Date().toISOString();
        const o = {
          id: `PJ-${String(db.seq.pesanan).padStart(5, '0')}`,
          pelangganId: p.id,
          pelangganNama: p.nama,
          pelangganTelepon: p.telepon,
          tanggalMasuk: now,
          petugasNama: me.nama,
          status: 'DITERIMA',
          statusPembayaran: 'BELUM_LUNAS',
          items: its,
          total: its.reduce((a, b) => a + b.subtotal, 0),
          riwayatStatus: [{ status: 'DITERIMA', waktu: now }],
          pembayaran: null,
        };
        db.pesanan.push(o);
        log(db, me, 'PESANAN_BUAT', `Membuat pesanan ${o.id} untuk ${p.nama} (${p.id}), total ${rp(o.total)}.`);
        return o;
      },
      { delay: 900 },
    ),
  updateStatus: (id, status) =>
    call((db, me) => {
      const o = db.pesanan.find((x) => x.id === id);
      if (!o) throw new ApiError(ERR.NOT_FOUND, 'Pesanan tidak ditemukan.', { status: 404 });
      const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
      if (status !== next) throw new ApiError(ERR.INVALID_TRANSITION, 'Status hanya bergerak ke tahap berikutnya.', { status: 409 });
      if (status === 'DIAMBIL' && o.statusPembayaran !== 'LUNAS') {
        throw new ApiError(ERR.INVALID_TRANSITION, 'Pesanan harus Selesai dan pembayaran Lunas.', { status: 409 });
      }
      o.status = status;
      o.riwayatStatus.push({ status, waktu: new Date().toISOString() });
      log(db, me, 'PESANAN_STATUS', `Mengubah status ${o.id} (${o.pelangganNama}) menjadi ${status}.`);
      return o;
    }),
  bayar: (id, { nominal }) =>
    call(
      (db, me) => {
        const o = db.pesanan.find((x) => x.id === id);
        if (!o) throw new ApiError(ERR.NOT_FOUND, 'Pesanan tidak ditemukan.', { status: 404 });
        if (o.statusPembayaran === 'LUNAS') {
          throw new ApiError(ERR.ALREADY_PAID, 'Pembayaran sebelumnya tetap tersimpan. Pembayaran kedua tidak dapat diproses.', { status: 409 });
        }
        const n = Number(nominal);
        if (!(n >= o.total)) {
          throw new ApiError(ERR.INSUFFICIENT_PAYMENT, `Nominal pembayaran kurang.`, { status: 400 });
        }
        o.statusPembayaran = 'LUNAS';
        o.pembayaran = { nominal: n, kembalian: n - o.total, waktu: new Date().toISOString(), petugasNama: me.nama };
        log(db, me, 'PEMBAYARAN', `Menerima pembayaran ${o.id} dari ${o.pelangganNama}: ${rp(o.total)} (dibayar ${rp(n)}).`);
        return o;
      },
      { delay: 900 },
    ),
};

/* ===================== RIWAYAT TRANSAKSI ===================== */
export const transaksi = {
  list: ({ q = '', filter = '', tanggal = '', page = 1, size = 4 } = {}) =>
    call((db) => {
      const list = db.pesanan
        .filter((o) => o.statusPembayaran === 'LUNAS')
        .filter((o) => matches(q, o.id, o.pelangganNama, o.pelangganTelepon))
        .filter((o) => !filter || (filter === 'DIAMBIL' ? o.status === 'DIAMBIL' : o.status !== 'DIAMBIL'))
        .filter((o) => !tanggal || toDateKey(o.pembayaran.waktu) === tanggal)
        .sort((a, b) => new Date(b.pembayaran.waktu) - new Date(a.pembayaran.waktu));
      return paginate(list, page, size);
    }),
};

/* ===================== USER ===================== */
function validateUser(db, data, id) {
  const fields = {};
  if (!norm(data.nama)) fields.nama = 'Nama wajib diisi.';
  if (!norm(data.username)) fields.username = 'Username wajib diisi.';
  else if (!/^[a-z0-9._]{3,30}$/.test(norm(data.username))) fields.username = 'Gunakan 3–30 huruf kecil, angka, titik atau garis bawah.';
  else if (db.users.some((u) => u.username === norm(data.username) && u.id !== id)) fields.username = 'Username sudah digunakan.';
  if (!id || data.password) {
    if (!data.password) fields.password = 'Password awal wajib diisi.';
    else if (data.password.length < 8) fields.password = 'Password minimal 8 karakter.';
  }
  if (!['ADMIN', 'PETUGAS'].includes(data.role)) fields.role = 'Pilih role.';
  if (Object.keys(fields).length) {
    const dup = fields.username === 'Username sudah digunakan.';
    throw new ApiError(dup ? ERR.DUPLICATE : ERR.VALIDATION, dup ? 'Username sudah digunakan. Pilih username lain untuk akun baru.' : Object.values(fields)[0], { fields, status: dup ? 409 : 400 });
  }
}
export const users = {
  list: ({ q = '', page = 1, size = 5 } = {}) =>
    call((db) => paginate(db.users.filter((u) => matches(q, u.nama, u.username)).map(publicUser), page, size), { roles: ['ADMIN'] }),
  create: (data) =>
    call(
      (db, me) => {
        validateUser(db, data);
        db.seq.user += 1;
        const u = { id: db.seq.user, nama: data.nama.trim(), username: norm(data.username), password: data.password, role: data.role, aktif: true, dibuat: new Date().toISOString() };
        db.users.push(u);
        log(db, me, 'USER_TAMBAH', `Membuat akun ${u.nama} (${u.username}, ${u.role}).`);
        return publicUser(u);
      },
      { roles: ['ADMIN'] },
    ),
  update: (id, data) =>
    call(
      (db, me) => {
        const u = db.users.find((x) => x.id === id);
        if (!u) throw new ApiError(ERR.NOT_FOUND, 'User tidak ditemukan.', { status: 404 });
        validateUser(db, { ...u, ...data, password: data.password || '' }, id);
        u.nama = data.nama.trim();
        u.username = norm(data.username);
        u.role = data.role;
        if (data.password) u.password = data.password;
        log(db, me, 'USER_EDIT', `Mengubah akun ${u.nama} (${u.username}, ${u.role})${data.password ? ', termasuk password' : ''}.`);
        return publicUser(u);
      },
      { roles: ['ADMIN'] },
    ),
  setAktif: (id, aktif) =>
    call(
      (db, me) => {
        const u = db.users.find((x) => x.id === id);
        if (!u) throw new ApiError(ERR.NOT_FOUND, 'User tidak ditemukan.', { status: 404 });
        if (u.id === me.id && !aktif) throw new ApiError(ERR.VALIDATION, 'Kamu tidak dapat menonaktifkan akunmu sendiri.');
        u.aktif = aktif;
        log(db, me, 'USER_STATUS', `${aktif ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${u.nama} (${u.username}).`);
        return publicUser(u);
      },
      { roles: ['ADMIN'] },
    ),
  remove: (id) =>
    call(
      (db, me) => {
        const u = db.users.find((x) => x.id === id);
        if (!u) throw new ApiError(ERR.NOT_FOUND, 'User tidak ditemukan.', { status: 404 });
        if (u.id === me.id) throw new ApiError(ERR.VALIDATION, 'Kamu tidak dapat menghapus akunmu sendiri.');
        db.users = db.users.filter((x) => x.id !== id);
        log(db, me, 'USER_HAPUS', `Menghapus akun ${u.nama} (${u.username}, ${u.role}).`);
        return { ok: true, id };
      },
      { roles: ['ADMIN'] },
    ),
};

/* ===================== LOG AKTIVITAS (Admin) ===================== */
export const aktivitas = {
  list: ({ q = '', kategori = '', tanggal = '', page = 1, size = 10 } = {}) =>
    call(
      (db) =>
        paginate(
          (db.aktivitas || [])
            .filter((a) => !kategori || a.aksi.startsWith(kategori))
            .filter((a) => !tanggal || toDateKey(a.waktu) === tanggal)
            .filter((a) => matches(q, a.userNama, a.keterangan)),
          page,
          size,
        ),
      { roles: ['ADMIN'] },
    ),
};
