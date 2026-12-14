/**
 * Data contoh untuk mode mock. Tanggal dibuat relatif terhadap hari ini
 * supaya dashboard "hari ini" selalu berisi data.
 */
function daysAgo(n, h = 9, m = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}
function addMin(iso, min) {
  return new Date(new Date(iso).getTime() + min * 60_000).toISOString();
}

const NAMA = [
  ['Budi Santoso', '0812-3456-7890'],
  ['Siti Aminah', '0812-9876-5432'],
  ['Andi Pratama', '0813-1111-2222'],
  ['Dian Sari', '0813-3333-4444'],
  ['Raka Wijaya', '0812-5555-6666'],
  ['Budi Setiawan', '0813-8888-0001'],
  ['Budi Hartono', '0812-7890-3344'],
  ['Maya Kartika', '0811-2020-3030'],
  ['Fajar Nugroho', '0857-1212-3434'],
  ['Lestari Wulandari', '0878-5656-7878'],
  ['Yoga Permana', '0812-4545-6767'],
  ['Intan Permatasari', '0813-9090-1010'],
  ['Hendra Gunawan', '0821-3131-4141'],
  ['Putri Ramadhani', '0822-5151-6161'],
  ['Agus Salim', '0812-7171-8181'],
  ['Nur Aini', '0813-9191-0202'],
  ['Rizal Fauzi', '0857-1313-2424'],
  ['Wulan Sari', '0878-3535-4646'],
  ['Tono Sutrisno', '0812-5757-6868'],
  ['Citra Dewi', '0813-7979-8080'],
  ['Eko Prasetyo', '0821-1414-2525'],
  ['Fitri Handayani', '0822-3636-4747'],
  ['Gilang Ramadhan', '0812-5858-6969'],
  ['Hana Pertiwi', ''],
  ['Joko Susilo', '0813-0101-0202'],
];

export function buildSeed() {
  const users = [
    { id: 1, nama: 'Admin LaundryKu', username: 'admin', password: 'admin123', role: 'ADMIN', aktif: true, dibuat: daysAgo(7) },
    { id: 2, nama: 'Nadia Putri', username: 'nadia.petugas', password: 'petugas123', role: 'PETUGAS', aktif: true, dibuat: daysAgo(7) },
    { id: 3, nama: 'Rizky Pratama', username: 'rizky.petugas', password: 'petugas123', role: 'PETUGAS', aktif: true, dibuat: daysAgo(6) },
    { id: 4, nama: 'Ayu Lestari', username: 'ayu.petugas', password: 'petugas123', role: 'PETUGAS', aktif: false, dibuat: daysAgo(6) },
  ];

  const pelanggan = NAMA.map(([nama, telepon], i) => ({
    id: `PL-${String(i + 1).padStart(3, '0')}`,
    nama,
    telepon,
    dibuat: daysAgo(30 - i),
  }));

  const layanan = [
    { id: 'LY-001', nama: 'Cuci + Setrika', jenis: 'KILOAN', satuan: 'kg', tarif: 7000, aktif: true },
    { id: 'LY-002', nama: 'Cuci Satuan', jenis: 'SATUAN', satuan: 'buah', tarif: 15000, aktif: true },
    { id: 'LY-003', nama: 'Setrika Saja', jenis: 'KILOAN', satuan: 'kg', tarif: 5000, aktif: true },
    { id: 'LY-004', nama: 'Cuci Bedcover', jenis: 'SATUAN', satuan: 'buah', tarif: 35000, aktif: false },
  ];
  const L = Object.fromEntries(layanan.map((l) => [l.id, l]));
  const P = Object.fromEntries(pelanggan.map((p) => [p.id, p]));

  const pesanan = [];
  const transitions = ['DITERIMA', 'DIPROSES', 'SELESAI', 'DIAMBIL'];
  function mk(no, pid, dayAgo, hh, mm, items, status, lunas, nominal, petugas = 'Nadia Putri') {
    const masuk = daysAgo(dayAgo, hh, mm);
    const its = items.map(([lid, q]) => ({
      layananId: lid,
      nama: L[lid].nama,
      jenis: L[lid].jenis,
      satuan: L[lid].satuan,
      kuantitas: q,
      tarif: L[lid].tarif,
      subtotal: Math.round(q * L[lid].tarif),
    }));
    const total = its.reduce((a, b) => a + b.subtotal, 0);
    const idx = transitions.indexOf(status);
    const riwayatStatus = transitions.slice(0, idx + 1).map((s, i) => ({ status: s, waktu: addMin(masuk, i === 0 ? 0 : 15 + i * 120) }));
    const pembayaran = lunas
      ? { nominal: nominal ?? total, kembalian: (nominal ?? total) - total, waktu: addMin(masuk, 30), petugasNama: petugas }
      : null;
    pesanan.push({
      id: `PJ-${String(no).padStart(5, '0')}`,
      pelangganId: pid,
      pelangganNama: P[pid].nama,
      pelangganTelepon: P[pid].telepon,
      tanggalMasuk: masuk,
      petugasNama: petugas,
      status,
      statusPembayaran: lunas ? 'LUNAS' : 'BELUM_LUNAS',
      items: its,
      total,
      riwayatStatus,
      pembayaran,
    });
  }

  // Data lama (3–5 hari lalu)
  const old = [
    ['PL-008', [['LY-001', 4]], 'DIAMBIL', true, 30000],
    ['PL-009', [['LY-002', 2]], 'DIAMBIL', true, 30000],
    ['PL-010', [['LY-001', 3.5]], 'DIAMBIL', true, 25000],
    ['PL-011', [['LY-003', 2]], 'DIAMBIL', true, 10000],
    ['PL-012', [['LY-001', 5]], 'DIAMBIL', true, 40000],
    ['PL-013', [['LY-002', 1]], 'DIAMBIL', true, 20000],
    ['PL-014', [['LY-001', 2]], 'SELESAI', true, 20000],
    ['PL-015', [['LY-001', 6]], 'SELESAI', false],
    ['PL-016', [['LY-002', 3]], 'DIAMBIL', true, 50000],
    ['PL-017', [['LY-001', 2.5]], 'SELESAI', false],
    ['PL-018', [['LY-003', 3]], 'DIAMBIL', true, 20000],
    ['PL-019', [['LY-001', 3]], 'DIPROSES', false],
    ['PL-020', [['LY-002', 2]], 'SELESAI', true, 30000],
    ['PL-021', [['LY-001', 4]], 'DIAMBIL', true, 30000],
    ['PL-022', [['LY-001', 1.5]], 'DIPROSES', false],
    ['PL-023', [['LY-002', 1]], 'DITERIMA', false],
    ['PL-005', [['LY-001', 3]], 'DIAMBIL', true, 25000],
    ['PL-001', [['LY-001', 2]], 'DIAMBIL', true, 15000],
    ['PL-002', [['LY-002', 1]], 'DIAMBIL', true, 15000],
  ];
  old.forEach(([pid, items, st, lunas, nominal], i) => {
    mk(101 + i, pid, 5 - Math.floor(i / 7), 8 + (i % 8), (i * 7) % 60, items, st, lunas, nominal, i % 2 ? 'Rizky Pratama' : 'Nadia Putri');
  });
  // Sesuai frame Figma
  mk(120, 'PL-005', 2, 10, 5, [['LY-001', 3]], 'DIAMBIL', true, 25000);
  mk(121, 'PL-004', 1, 11, 20, [['LY-001', 2], ['LY-003', 0.8]], 'DIAMBIL', true, 20000);
  mk(122, 'PL-003', 1, 14, 10, [['LY-001', 2.5], ['LY-002', 1]], 'SELESAI', true, 35000);
  mk(123, 'PL-002', 0, 9, 15, [['LY-001', 2.5]], 'DITERIMA', false);
  mk(124, 'PL-001', 0, 9, 45, [['LY-001', 3], ['LY-002', 2]], 'DIPROSES', false);

  return { users, pelanggan, layanan, pesanan, aktivitas: [], seq: { pelanggan: pelanggan.length, layanan: layanan.length, pesanan: 124, user: users.length } };
}
