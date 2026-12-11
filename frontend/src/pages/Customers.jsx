import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { pelanggan } from '../api';
import { useAsync, useDebounced } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Card, EmptyState, ErrorState, Pagination, SearchInput, Skeleton } from '../components/ui';

const SIZE = 5;

/** S04 — Data Pelanggan (state: empty, searching, no result, error, normal) */
export default function Customers() {
  usePageTitle('Data Pelanggan');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q.trim());
  const { loading, error, data, reload } = useAsync(() => pelanggan.list({ q: dq, page, size: SIZE }), [dq, page]);

  const tambah = (
    <Link to="/pelanggan/baru" className="btn btn-primary">
      <Plus /> Tambah Pelanggan
    </Link>
  );

  return (
    <>
      <PageHead title="Data Pelanggan" desc="Kelola data pelanggan laundry." action={tambah} />
      <Card>
        <div className="toolbar">
          <SearchInput
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(1);
            }}
            placeholder="Cari nama atau nomor telepon..."
          />
        </div>

        {loading && <Skeleton rows={4} />}
        {error && <ErrorState onRetry={reload} />}
        {data && data.total === 0 && !dq && (
          <EmptyState title="Belum ada pelanggan" desc="Tambahkan pelanggan pertama untuk membuat pesanan." action={tambah} />
        )}
        {data && data.total === 0 && dq && (
          <EmptyState title="Pelanggan tidak ditemukan" desc="Coba nama atau nomor telepon lain." action={tambah} />
        )}
        {data && data.total > 0 && (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nama pelanggan</th>
                    <th>No. telepon</th>
                    <th>Jumlah pesanan</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((p) => (
                    <tr key={p.id}>
                      <td className="strong">{p.id}</td>
                      <td>{p.nama}</td>
                      <td>{p.telepon || <span className="muted">-</span>}</td>
                      <td>{p.jumlahPesanan} pesanan</td>
                      <td>
                        <Link to={`/pelanggan/${p.id}/edit`} className="btn btn-outline">Edit</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span>
                Menampilkan {data.items.length} dari {data.total} data
              </span>
              <Pagination page={data.page} total={data.total} size={SIZE} onChange={setPage} />
            </div>
          </>
        )}
      </Card>
      <p className="footnote">Pelanggan dicatat sebagai data dan tidak memiliki akun login.</p>
    </>
  );
}
