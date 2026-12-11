const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** 51000 -> "Rp51.000" */
export function rupiah(n) {
  const v = Math.round(Number(n) || 0);
  return 'Rp' + v.toLocaleString('id-ID');
}

/** "60.000" / "60000" -> 60000 ; "" -> null */
export function parseRupiah(s) {
  const digits = String(s ?? '').replace(/[^\d]/g, '');
  return digits === '' ? null : Number(digits);
}

/** 60000 -> "60.000" (untuk ditampilkan di input) */
export function formatThousands(n) {
  if (n === null || n === undefined || n === '') return '';
  return Number(n).toLocaleString('id-ID');
}

const pad = (n) => String(n).padStart(2, '0');

/** ISO -> "04 Des 2026" */
export function tanggal(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${pad(d.getDate())} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

/** ISO -> "04 Des 2026 · 09:45" */
export function tanggalJam(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${tanggal(iso)} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO -> "04 Des · 09:45" */
export function tanggalSingkatJam(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${pad(d.getDate())} ${BULAN[d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Date -> "2026-12-04" (nilai input type=date, zona lokal) */
export function toDateKey(d) {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

export function salam(date = new Date()) {
  const h = date.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
}

/** 2.5 -> "2,5" */
export function angka(n) {
  return Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

export function satuanLabel(unit) {
  return unit === 'kg' ? 'kg' : 'buah';
}
