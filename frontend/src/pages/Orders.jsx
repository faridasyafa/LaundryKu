import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { pesanan } from '../api';
import { useAsync, useDebounced } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Button, Card, EmptyState, ErrorState, Pagination, SearchInput, Skeleton, STATUS_LABEL } from '../components/ui';
import OrderTable from '../components/OrderTable';
import { tanggal } from '../utils/format';

const SIZE = 4;
const STATUS_OPTS = [
  { value: '', label: 'Semua status' },
  { value: 'DITERIMA', label: 'Diterima' },
  { value: 'DIPROSES', label: 'Diproses' },
  { value: 'SELESAI', label: 'Selesai' },
  { value: 'DIAMBIL', label: 'Diambil' },
];

/** S10 — Daftar Pesanan — state: loading, empty, no result, filtered, error, normal */
export default function Orders() {
  usePageTitle('Daftar Pesanan');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const status = params.get('status') || '';
  const tgl = params.get('tanggal') || '';
  const page = Number(params.get('page') || 1);
  const dq = useDebounced(q.trim());
  const { loading, error, data, reload } = useAsync(() => pesanan.list({ q: dq, status, tanggal: tgl, page, size: SIZE }), [dq, status, tgl, page]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const filtered = !!(dq || status || tgl);
  const resetFilter = () => {
    setQ('');
    setParams({}, { replace: true });
  };
  const buat = (
    <Link to="/pesanan/baru" className="btn btn-primary">
      <Plus /> Buat Pesanan
    </Link>
  );

  return (
    <>
      <PageHead title="Daftar Pesanan" desc="Cari dan pantau seluruh pesanan laundry." action={buat} />
      <Card>
        <div className="toolbar">
          <SearchInput value={q} onChange={(v) => { setQ(v); update({ q: v }); }} placeholder="Cari ID, nama atau telepon..." />
          <select className="select select-pill" style={{ width: 170 }} value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Filter status">
            {STATUS_OPTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <input type="date" className="input date-input" value={tgl} onChange={(e) => update({ tanggal: e.target.value })} aria-label="Filter tanggal" />
        </div>

        {filtered && data && data.total > 0 && (
          <div className="row mb-16">
            <Alert type="info" className="spacer">
              Filter: {[dq && `“${dq}”`, status && `Status: ${STATUS_LABEL[status]}`, tgl && tanggal(tgl)].filter(Boolean).join(' · ')}
            </Alert>
            <Button variant="outline" onClick={resetFilter}>Reset filter</Button>
          </div>
        )}

        {loading && <Skeleton rows={4} />}
        {error && <ErrorState onRetry={reload} />}
        {data && data.total === 0 && !filtered && (
          <EmptyState title="Belum ada pesanan" desc="Buat pesanan pertama untuk memulai." action={buat} />
        )}
        {data && data.total === 0 && filtered && (
          <EmptyState
            title="Pesanan tidak ditemukan"
            desc="Coba ID, nama, telepon atau filter berbeda."
            action={<Button variant="outline" onClick={resetFilter}>Reset filter</Button>}
          />
        )}
        {data && data.total > 0 && !loading && (
          <>
            <OrderTable rows={data.items} />
            <div className="table-foot">
              <span>
                Menampilkan {(data.page - 1) * SIZE + 1}–{(data.page - 1) * SIZE + data.items.length} dari {data.total} pesanan
              </span>
              <Pagination page={data.page} total={data.total} size={SIZE} onChange={(p) => update({ page: String(p) })} />
            </div>
          </>
        )}
      </Card>
      <Alert type="info" className="mt-20">Status pesanan bergerak berurutan: Diterima → Diproses → Selesai → Diambil.</Alert>
    </>
  );
}
