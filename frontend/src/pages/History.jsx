import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { transaksi } from '../api';
import { useAsync, useDebounced } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Badge, Button, Card, EmptyState, ErrorState, Pagination, SearchInput, Skeleton } from '../components/ui';
import { rupiah, tanggal } from '../utils/format';

const SIZE = 4;
const FILTERS = [
  { value: '', label: 'Semua pembayaran' },
  { value: 'DIAMBIL', label: 'Lunas · sudah diambil' },
  { value: 'BELUM_DIAMBIL', label: 'Lunas · belum diambil' },
];

/** S13 — Riwayat Transaksi — state: empty, no result, filtered, error, normal */
export default function History() {
  usePageTitle('Riwayat Transaksi');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [tgl, setTgl] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q.trim());
  const { loading, error, data, reload } = useAsync(() => transaksi.list({ q: dq, filter, tanggal: tgl, page, size: SIZE }), [dq, filter, tgl, page]);
  const filtered = !!(dq || filter || tgl);
  const reset = () => { setQ(''); setFilter(''); setTgl(''); setPage(1); };
  const buat = <Link to="/pesanan/baru" className="btn btn-primary"><Plus /> Buat Pesanan</Link>;

  return (
    <>
      <PageHead title="Riwayat Transaksi" desc="Telusuri transaksi laundry yang telah tercatat." />
      <Card>
        <div className="toolbar">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari ID, nama atau telepon..." />
          <select className="select select-pill" style={{ width: 220 }} value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} aria-label="Filter pembayaran">
            {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
          <input type="date" className="input date-input" value={tgl} onChange={(e) => { setTgl(e.target.value); setPage(1); }} aria-label="Filter tanggal bayar" />
        </div>
        {filtered && data && data.total > 0 && (
          <div className="row mb-16">
            <Alert type="info" className="spacer">
              Pembayaran: {FILTERS.find((f) => f.value === filter).label}{tgl ? ` · ${tanggal(tgl)}` : ''}{dq ? ` · “${dq}”` : ''}
            </Alert>
            <Button variant="outline" onClick={reset}>Reset filter</Button>
          </div>
        )}
        {loading && <Skeleton rows={4} />}
        {error && <ErrorState message="Terjadi kendala. Silakan coba beberapa saat lagi." onRetry={reload} />}
        {data && data.total === 0 && !filtered && <EmptyState title="Belum ada transaksi" desc="Pembayaran yang tercatat akan muncul di sini." action={buat} />}
        {data && data.total === 0 && filtered && (
          <EmptyState title="Transaksi tidak ditemukan" desc="Coba pencarian atau tanggal lain." action={<Button variant="outline" onClick={reset}>Reset filter</Button>} />
        )}
        {data && data.total > 0 && !loading && (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>ID Pesanan</th><th>Pelanggan</th><th>Tanggal bayar</th><th>Total</th><th>Pembayaran</th><th>Kembalian</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {data.items.map((o) => (
                    <tr key={o.id}>
                      <td className="strong">{o.id}</td>
                      <td>{o.pelangganNama}</td>
                      <td>{tanggal(o.pembayaran.waktu)}</td>
                      <td className="num">{rupiah(o.total)}</td>
                      <td><Badge status="LUNAS" /></td>
                      <td className="num">{rupiah(o.pembayaran.kembalian)}</td>
                      <td><Link to={`/pesanan/${o.id}`} className="btn btn-tonal">Detail</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span>Menampilkan {(data.page - 1) * SIZE + 1}–{(data.page - 1) * SIZE + data.items.length} dari {data.total} transaksi</span>
              <Pagination page={data.page} total={data.total} size={SIZE} onChange={setPage} />
            </div>
          </>
        )}
      </Card>
      <Alert type="info" className="mt-20">Tarif pada riwayat mengikuti nilai saat transaksi dibuat, bukan tarif layanan saat ini.</Alert>
    </>
  );
}
