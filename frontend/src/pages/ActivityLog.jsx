import { useState } from 'react';
import { aktivitas } from '../api';
import { useAsync, useDebounced } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Button, Card, EmptyState, ErrorState, Pagination, SearchInput, Skeleton } from '../components/ui';
import { tanggal, tanggalJam } from '../utils/format';

const SIZE = 10;
const KATEGORI = [
  { value: '', label: 'Semua aktivitas' },
  { value: 'LOGIN', label: 'Login & keluar' },
  { value: 'PELANGGAN', label: 'Pelanggan' },
  { value: 'PESANAN', label: 'Pesanan' },
  { value: 'PEMBAYARAN', label: 'Pembayaran' },
  { value: 'LAYANAN', label: 'Layanan & tarif' },
  { value: 'USER', label: 'Akun user' },
];
const LABEL = {
  LOGIN: 'Login',
  LOGIN_GAGAL: 'Login gagal',
  LOGOUT: 'Keluar',
  PELANGGAN_TAMBAH: 'Tambah pelanggan',
  PELANGGAN_EDIT: 'Edit pelanggan',
  PELANGGAN_HAPUS: 'Hapus pelanggan',
  PESANAN_BUAT: 'Pesanan baru',
  PESANAN_STATUS: 'Ubah status',
  PEMBAYARAN: 'Pembayaran',
  LAYANAN_TAMBAH: 'Tambah layanan',
  LAYANAN_EDIT: 'Edit layanan',
  USER_TAMBAH: 'Tambah akun',
  USER_EDIT: 'Edit akun',
  USER_STATUS: 'Status akun',
  USER_HAPUS: 'Hapus akun',
};
const TONE = (aksi) =>
  aksi.endsWith('HAPUS') || aksi === 'LOGIN_GAGAL' ? 'danger' : aksi === 'PEMBAYARAN' ? 'success' : aksi.startsWith('LOGIN') || aksi === 'LOGOUT' ? 'muted' : 'info';

/** Log Aktivitas (Admin): siapa melakukan apa, kapan. */
export default function ActivityLog() {
  usePageTitle('Log Aktivitas');
  const [q, setQ] = useState('');
  const [kategori, setKategori] = useState('');
  const [tgl, setTgl] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q.trim());
  const { loading, error, data, reload } = useAsync(() => aktivitas.list({ q: dq, kategori, tanggal: tgl, page, size: SIZE }), [dq, kategori, tgl, page]);
  const filtered = !!(dq || kategori || tgl);
  const reset = () => { setQ(''); setKategori(''); setTgl(''); setPage(1); };

  return (
    <>
      <PageHead title="Log Aktivitas" desc="Catatan siapa melakukan apa dan kapan: login, data pelanggan, pesanan, pembayaran, dan akun." />
      <Card>
        <div className="toolbar">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nama user atau keterangan..." />
          <select className="select select-pill" style={{ width: 200 }} value={kategori} onChange={(e) => { setKategori(e.target.value); setPage(1); }} aria-label="Filter aktivitas">
            {KATEGORI.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
          <input type="date" className="input date-input" value={tgl} onChange={(e) => { setTgl(e.target.value); setPage(1); }} aria-label="Filter tanggal" />
          {filtered && <Button variant="outline" onClick={reset}>Reset filter</Button>}
        </div>
        {loading && <Skeleton rows={5} />}
        {error && <ErrorState onRetry={reload} />}
        {data && data.total === 0 && (
          <EmptyState
            title={filtered ? 'Aktivitas tidak ditemukan' : 'Belum ada aktivitas'}
            desc={filtered ? `Coba filter lain${tgl ? ` selain ${tanggal(tgl)}` : ''}.` : 'Aktivitas baru akan tercatat otomatis mulai sekarang.'}
          />
        )}
        {data && data.total > 0 && !loading && (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Waktu</th><th>User</th><th>Aktivitas</th><th>Keterangan</th></tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{tanggalJam(a.waktu)}</td>
                      <td>
                        <div className="strong">{a.userNama || '-'}</div>
                        {a.userRole && <div className="muted t-12">{a.userRole === 'ADMIN' ? 'Admin' : 'Petugas'}</div>}
                      </td>
                      <td><span className={`log-tag log-${TONE(a.aksi)}`}>{LABEL[a.aksi] || a.aksi}</span></td>
                      <td>{a.keterangan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span>Menampilkan {(data.page - 1) * SIZE + 1}–{(data.page - 1) * SIZE + data.items.length} dari {data.total} aktivitas</span>
              <Pagination page={data.page} total={data.total} size={SIZE} onChange={setPage} />
            </div>
          </>
        )}
      </Card>
      <Alert type="info" className="mt-20">Log dicatat otomatis oleh sistem dan tidak bisa diubah. Hanya Admin yang dapat melihat halaman ini.</Alert>
    </>
  );
}
