import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { pesanan, ERR } from '../api';
import { useAsync } from '../utils/hooks';
import { useToast } from '../context/ToastContext';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Skeleton, STATUS_LABEL } from '../components/ui';
import { angka, rupiah, tanggalJam, tanggalSingkatJam } from '../utils/format';

const FLOW = ['DITERIMA', 'DIPROSES', 'SELESAI', 'DIAMBIL'];
const NEXT_ACTION = {
  DITERIMA: { to: 'DIPROSES', label: 'Mulai Proses', title: 'Mulai proses pesanan?' },
  DIPROSES: { to: 'SELESAI', label: 'Tandai Selesai', title: 'Tandai pesanan selesai?' },
  SELESAI: { to: 'DIAMBIL', label: 'Tandai Diambil', title: 'Tandai pesanan diambil?' },
};

/** S11 — Detail Pesanan — state: normal, transition confirmation, blocked action, error, ready for pickup, taken */
export default function OrderDetail() {
  const { id } = useParams();
  usePageTitle('Detail Pesanan');
  const toast = useToast();
  const { loading, error, data: o, reload, setData } = useAsync(() => pesanan.get(id), [id]);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actErr, setActErr] = useState(null);

  async function doTransition() {
    setBusy(true);
    setActErr(null);
    try {
      const updated = await pesanan.updateStatus(o.id, confirm.to);
      setData(updated);
      toast(`Status ${updated.id} menjadi ${STATUS_LABEL[updated.status]}.`);
      setConfirm(null);
    } catch (e) {
      setConfirm(null);
      setActErr(e.code === ERR.INVALID_TRANSITION ? e.message : 'Muat ulang detail untuk memeriksa status terkini.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return (<><PageHead title="Detail Pesanan" desc="Rincian transaksi dan perkembangan pengerjaan." /><Card><Skeleton rows={4} /></Card></>);
  if (error)
    return (
      <>
        <PageHead title="Detail Pesanan" desc="Rincian transaksi dan perkembangan pengerjaan." />
        <Card title={error.code === ERR.NOT_FOUND ? 'Pesanan tidak ditemukan' : 'Detail gagal dimuat'}>
          {error.code === ERR.NOT_FOUND ? (
            <EmptyState title={`Pesanan ${id} tidak ditemukan`} desc="Periksa kembali ID pesanan." action={<Link className="btn btn-outline" to="/pesanan">Kembali ke daftar</Link>} />
          ) : (
            <ErrorState onRetry={reload} />
          )}
        </Card>
      </>
    );

  const idx = FLOW.indexOf(o.status);
  const lunas = o.statusPembayaran === 'LUNAS';
  const next = NEXT_ACTION[o.status];
  const pickupBlocked = o.status !== 'SELESAI' || !lunas;
  const waktu = Object.fromEntries(o.riwayatStatus.map((r) => [r.status, r.waktu]));
  const pendingNote = { DIPROSES: 'Menunggu diproses', SELESAI: 'Menunggu pengerjaan', DIAMBIL: 'Selesai + lunas' };

  return (
    <>
      <PageHead title="Detail Pesanan" desc="Rincian transaksi dan perkembangan pengerjaan." />
      <div className="stack">
        <Card>
          <div className="row" style={{ alignItems: 'center', marginBottom: 20 }}>
            <h2 className="t-24">{o.id}</h2>
            <span className="spacer" />
            <Badge status={o.status} />
            <Badge status={o.statusPembayaran} />
          </div>
          <div className="info-grid">
            <div><div className="label">Pelanggan</div><div className="value">{o.pelangganNama}</div></div>
            <div><div className="label">Telepon</div><div className="value">{o.pelangganTelepon || '-'}</div></div>
            <div><div className="label">Tanggal masuk</div><div className="value">{tanggalJam(o.tanggalMasuk)}</div></div>
            <div><div className="label">Dibuat oleh</div><div className="value">{o.petugasNama}</div></div>
          </div>
        </Card>

        <Card title="Perkembangan pesanan">
          <div className="timeline">
            {FLOW.map((s, i) => (
              <div key={s} className={`tl-item ${i > idx ? 'pending' : ''}`}>
                <Badge status={s} />
                <span className="tl-time">{waktu[s] ? tanggalSingkatJam(waktu[s]) : pendingNote[s]}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid-main-side">
          <Card title="Layanan & tarif transaksi">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Layanan</th><th>Kuantitas</th><th>Tarif</th><th>Subtotal</th></tr></thead>
                <tbody>
                  {o.items.map((i) => (
                    <tr key={i.layananId}>
                      <td className="strong">{i.nama}</td>
                      <td>{angka(i.kuantitas)} {i.satuan}</td>
                      <td className="num">{rupiah(i.tarif)}</td>
                      <td className="num">{rupiah(i.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="row mt-16">
              <span className="muted">Total tagihan</span>
              <span className="spacer" />
              <span className="t-32" style={{ color: 'var(--dark)' }}>{rupiah(o.total)}</span>
            </div>
            <p className="t-12 muted mt-8">Tarif transaksi tersimpan dan tidak dapat diedit.</p>
            {o.pembayaran && (
              <Alert type="success" className="mt-16">
                Dibayar {tanggalJam(o.pembayaran.waktu)} · Diterima {rupiah(o.pembayaran.nominal)} · Kembalian {rupiah(o.pembayaran.kembalian)}
              </Alert>
            )}
          </Card>

          <Card title="Aksi pesanan">
            <div className="stack" style={{ gap: 14 }}>
              {o.status === 'DIAMBIL' ? (
                <>
                  <Alert type="success">Seluruh proses pesanan telah selesai.</Alert>
                  <Link to="/pesanan" className="btn btn-outline">Kembali ke daftar</Link>
                </>
              ) : (
                <>
                  {next && next.to !== 'DIAMBIL' && (
                    <Button block onClick={() => setConfirm(next)}>{next.label}</Button>
                  )}
                  {!lunas ? (
                    <Link to={`/pembayaran?pesanan=${o.id}`} className="btn btn-outline btn-block">Catat Pembayaran</Link>
                  ) : null}
                  <Button
                    block
                    variant={pickupBlocked ? 'tonal' : 'primary'}
                    disabled={pickupBlocked}
                    onClick={() => setConfirm(NEXT_ACTION.SELESAI)}
                  >
                    Tandai Diambil
                  </Button>
                  {pickupBlocked ? (
                    <p className="muted">Belum dapat diambil. Pesanan harus Selesai dan Lunas.</p>
                  ) : (
                    <Alert type="success">Pesanan sudah Selesai dan Lunas. Siap diambil.</Alert>
                  )}
                </>
              )}
              {actErr && (
                <>
                  <Alert type="danger">{actErr}</Alert>
                  <Button onClick={() => { setActErr(null); reload(); }}>Coba lagi</Button>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        eyebrow="Status transition confirmation"
        title={confirm?.title}
        desc="Status hanya bergerak ke tahap berikutnya."
        warning="Status hanya bergerak ke tahap berikutnya."
        confirmLabel={confirm ? `Ya, ${confirm.label.replace('Tandai ', 'Tandai ')}` : ''}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={doTransition}
      />
    </>
  );
}
