import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { pesanan, ERR } from '../api';
import { useAsync } from '../utils/hooks';
import { useToast } from '../context/ToastContext';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Badge, Button, Card, EmptyState, ErrorState, Skeleton, TextField } from '../components/ui';
import { angka, formatThousands, parseRupiah, rupiah, tanggalJam } from '../utils/format';

function suggestions(total) {
  const s = [total];
  for (const step of [10_000, 50_000, 100_000]) {
    const v = Math.ceil(total / step) * step;
    if (!s.includes(v)) s.push(v);
  }
  return s.slice(0, 3);
}

/** S12 — Pembayaran — state: empty input, insufficient, valid, submitting, paid, already paid */
export default function Payment() {
  usePageTitle('Pembayaran');
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('pesanan') || '';
  const list = useAsync(() => pesanan.belumLunas(), []);
  const order = useAsync(() => (selectedId ? pesanan.get(selectedId) : Promise.resolve(null)), [selectedId]);

  const options = list.data || [];
  const choose = (id) => setParams(id ? { pesanan: id } : {}, { replace: true });

  return (
    <>
      <PageHead title="Pembayaran" desc="Catat pembayaran sekali secara lunas." />
      <div className="row mb-16" style={{ alignItems: 'flex-end' }}>
        <div className="field spacer">
          <label className="field-label" htmlFor="pilih-pesanan">Pilih pesanan</label>
          <select id="pilih-pesanan" className="select" value={selectedId} onChange={(e) => choose(e.target.value)} disabled={list.loading}>
            <option value="">{list.loading ? 'Memuat pesanan…' : options.length ? '— Pilih pesanan belum lunas —' : 'Tidak ada pesanan belum lunas'}</option>
            {selectedId && order.data && !options.some((o) => o.id === selectedId) && (
              <option value={selectedId}>{selectedId} · {order.data.pelangganNama} (sudah lunas)</option>
            )}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} · {o.pelangganNama} · {rupiah(o.total)}
              </option>
            ))}
          </select>
        </div>
        <Link to="/pesanan" className="btn btn-outline" style={{ height: 46 }}>Cari Pesanan</Link>
      </div>
      {list.error && <ErrorState onRetry={list.reload} />}

      {!selectedId && !list.loading && (
        <Card>
          <EmptyState
            title={options.length ? 'Pilih pesanan untuk dibayar' : 'Semua pesanan sudah lunas'}
            desc={options.length ? `${options.length} pesanan menunggu pembayaran.` : 'Pembayaran baru muncul setelah pesanan dibuat.'}
          />
        </Card>
      )}
      {selectedId && order.loading && <Card><Skeleton rows={4} /></Card>}
      {selectedId && order.error && (
        <Card>
          {order.error.code === ERR.NOT_FOUND ? <EmptyState title="Pesanan tidak ditemukan" desc="Pilih pesanan lain." /> : <ErrorState onRetry={order.reload} />}
        </Card>
      )}
      {order.data && !order.loading && (
        <PaymentForm key={order.data.id} order={order.data} onPaid={(o) => { order.setData(o); list.reload(); }} />
      )}
    </>
  );
}

function PaymentForm({ order, onPaid }) {
  const toast = useToast();
  const [raw, setRaw] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const [justPaid, setJustPaid] = useState(false);

  const total = order.total;
  const nominal = parseRupiah(raw);
  const paid = order.statusPembayaran === 'LUNAS';
  const kurang = nominal !== null && nominal < total ? total - nominal : 0;
  const valid = nominal !== null && nominal >= total;

  async function proses() {
    setTouched(true);
    if (!valid || saving) return;
    setSaving(true);
    setErr(null);
    try {
      const o = await pesanan.bayar(order.id, { nominal });
      toast(`${o.id} · pembayaran tercatat.`);
      setJustPaid(true);
      onPaid(o);
    } catch (e) {
      if (e.code === ERR.ALREADY_PAID) setErr({ type: 'warning', text: e.message });
      else if (e.code === ERR.INSUFFICIENT_PAYMENT) setErr({ type: 'danger', text: `Kurang ${rupiah(kurang)}. Tambahkan nominal pembayaran.` });
      else setErr({ type: 'danger', text: 'Terjadi kendala. Silakan coba beberapa saat lagi.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid-half">
      <Card title="Detail pesanan">
        <div className="kv"><span>ID pesanan</span><span className="strong">{order.id}</span></div>
        <div className="kv"><span>Pelanggan</span><span>{order.pelangganNama}</span></div>
        <div className="kv"><span>Tanggal</span><span>{tanggalJam(order.tanggalMasuk)}</span></div>
        <div className="kv"><span>Status pembayaran</span><span><Badge status={order.statusPembayaran} /></span></div>
        <h3 className="t-16 strong mt-16 mb-8">Rincian layanan</h3>
        {order.items.map((i) => (
          <div className="kv" key={i.layananId}>
            <span>{i.nama} · {angka(i.kuantitas)} {i.satuan}</span>
            <span>{rupiah(i.subtotal)}</span>
          </div>
        ))}
        <div className="sum-box mt-16">
          <div className="label">Total tagihan</div>
          <div className="value">{rupiah(total)}</div>
        </div>
      </Card>

      <Card title={paid ? (justPaid ? 'Pembayaran berhasil' : 'Pesanan sudah lunas') : 'Pembayaran tunai'}>
        {paid ? (
          <div className="stack" style={{ gap: 16 }}>
            <div><Badge status="LUNAS" /></div>
            {justPaid ? (
              <Alert type="success">{order.id} · pembayaran tercatat satu kali.</Alert>
            ) : (
              <Alert type="warning">Pembayaran sebelumnya tetap tersimpan. Pembayaran kedua tidak dapat diproses.</Alert>
            )}
            <div className="strong" style={{ color: 'var(--primary)' }}>
              Diterima {rupiah(order.pembayaran.nominal)} · Kembalian {rupiah(order.pembayaran.kembalian)}
            </div>
            <div className="row">
              <Link to={`/pesanan/${order.id}`} className="btn btn-outline">Lihat Detail Pesanan</Link>
              {!justPaid && <Button disabled>Proses Pembayaran</Button>}
            </div>
          </div>
        ) : (
          <form className="stack" style={{ gap: 16 }} onSubmit={(e) => { e.preventDefault(); proses(); }} noValidate>
            <TextField
              label="Nominal diterima (Rp)"
              required
              inputMode="numeric"
              placeholder={`Minimal ${formatThousands(total)}`}
              value={raw}
              autoFocus
              error={touched && kurang > 0}
              onChange={(e) => { setRaw(formatThousands(parseRupiah(e.target.value))); setErr(null); setTouched(true); }}
              disabled={saving}
            />
            <div className="row" style={{ gap: 8 }}>
              {suggestions(total).map((v, i) => (
                <Button key={v} variant={nominal === v ? 'tonal' : 'outline'} onClick={() => { setRaw(formatThousands(v)); setTouched(true); setErr(null); }} disabled={saving}>
                  {i === 0 ? 'Uang pas' : rupiah(v)}
                </Button>
              ))}
            </div>
            {nominal === null && <Alert type="info">Masukkan nominal minimal {rupiah(total)}.</Alert>}
            {kurang > 0 && <Alert type="danger">Kurang {rupiah(kurang)}. Tambahkan nominal pembayaran.</Alert>}
            {valid && (
              <div className="sum-box">
                <div className="label">Kembalian otomatis</div>
                <div className="value">{rupiah(nominal - total)}</div>
              </div>
            )}
            {saving && <Alert type="info">Permintaan sedang diproses.</Alert>}
            {err && <Alert type={err.type}>{err.text}</Alert>}
            <p className="muted">Pembayaran dicatat sekali secara lunas. Periksa nominal sebelum memproses.</p>
            <div className="row">
              <Link to={`/pesanan/${order.id}`} className="btn btn-outline">Kembali</Link>
              <Button type="submit" loading={saving} disabled={!valid}>Proses Pembayaran</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
