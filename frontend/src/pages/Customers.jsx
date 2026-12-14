import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { pelanggan, ERR } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync, useDebounced } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Pagination, SearchInput, Skeleton } from '../components/ui';

const SIZE = 5;

/** S04 — Data Pelanggan (state: empty, searching, no result, error, normal) */
export default function Customers() {
  usePageTitle('Data Pelanggan');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q.trim());
  const { loading, error, data, reload } = useAsync(() => pelanggan.list({ q: dq, page, size: SIZE }), [dq, page]);
  const { user: me } = useAuth();
  const isAdmin = me?.role === 'ADMIN';
  const toast = useToast();
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState(null);

  async function hapus() {
    setDeleting(true);
    setDeleteErr(null);
    try {
      await pelanggan.remove(toDelete.id);
      toast(`Pelanggan ${toDelete.nama} dihapus${toDelete.jumlahPesanan ? ` beserta ${toDelete.jumlahPesanan} pesanan` : ''}.`);
      setToDelete(null);
      if (data?.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      setDeleteErr(e.code === ERR.HAS_ACTIVE_ORDERS || e.code === ERR.VALIDATION ? e.message : 'Terjadi kendala. Silakan coba beberapa saat lagi.');
    } finally {
      setDeleting(false);
    }
  }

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
                    <th>No.</th>
                    <th>ID</th>
                    <th>Nama pelanggan</th>
                    <th>No. telepon</th>
                    <th>Jumlah pesanan</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((p, i) => (
                    <tr key={p.id}>
                      <td className="muted">{(data.page - 1) * SIZE + i + 1}</td>
                      <td className="strong">{p.id}</td>
                      <td>{p.nama}</td>
                      <td>{p.telepon || <span className="muted">-</span>}</td>
                      <td>{p.jumlahPesanan} pesanan</td>
                      <td>
                        <div className="row" style={{ gap: 8 }}>
                          <Link to={`/pelanggan/${p.id}/edit`} className="btn btn-outline">Edit</Link>
                          {isAdmin && (
                            <Button variant="danger-outline" onClick={() => { setDeleteErr(null); setToDelete(p); }}>
                              Hapus
                            </Button>
                          )}
                        </div>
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

      <ConfirmDialog
        open={!!toDelete}
        eyebrow="Hapus pelanggan"
        title="Hapus pelanggan ini?"
        desc={toDelete ? `${toDelete.id} · ${toDelete.nama}${toDelete.telepon ? ' · ' + toDelete.telepon : ''}` : ''}
        warning={
          toDelete && !deleteErr
            ? toDelete.jumlahPesanan > 0
              ? `${toDelete.nama} beserta ${toDelete.jumlahPesanan} pesanan dan pembayarannya akan dihapus permanen, termasuk dari Dashboard dan Riwayat. Tindakan ini tidak bisa dibatalkan.`
              : `${toDelete.nama} akan dihapus permanen dari daftar pelanggan.`
            : ''
        }
        error={deleteErr}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={hapus}
      />
    </>
  );
}
