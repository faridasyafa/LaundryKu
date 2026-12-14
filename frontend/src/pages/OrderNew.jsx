import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { layanan, pelanggan, pesanan } from '../api';
import { useAsync, useDebounced } from '../utils/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Modal, SelectField, Skeleton, TextField } from '../components/ui';
import CustomerFormFields, { validateCustomer } from '../components/CustomerFormFields';
import { findDuplicates, NameDuplicateDialog, PhoneDuplicateAlert, phoneDuplicateFromError } from '../components/CustomerDuplicate';
import { angka, rupiah, tanggal } from '../utils/format';

/* ======================= Draft pesanan (disimpan di sessionStorage) ======================= */
const KEY = 'laundryku.orderDraft';
const EMPTY = { customer: null, items: [] };
const DraftCtx = createContext(null);

export function OrderDraftProvider({ children }) {
  const [draft, setDraft] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(KEY)) || EMPTY;
    } catch {
      return EMPTY;
    }
  });
  useEffect(() => {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  }, [draft]);
  const api = useMemo(
    () => ({
      draft,
      setCustomer: (customer) => setDraft((d) => ({ ...d, customer })),
      addItem: (item) => setDraft((d) => ({ ...d, items: [...d.items, item] })),
      removeItem: (key) => setDraft((d) => ({ ...d, items: d.items.filter((i) => i.key !== key) })),
      reset: () => setDraft(EMPTY),
    }),
    [draft],
  );
  return <DraftCtx.Provider value={api}>{children}</DraftCtx.Provider>;
}
const useDraft = () => useContext(DraftCtx);

function Stepper({ step }) {
  const steps = ['Pilih pelanggan', 'Rincian layanan', 'Review & simpan'];
  return (
    <ol className="stepper" aria-label="Langkah buat pesanan" style={{ listStyle: 'none', padding: 0 }}>
      {steps.map((s, i) => (
        <li key={s} className={`step ${i + 1 === step ? 'current' : i + 1 < step ? 'done' : ''}`} aria-current={i + 1 === step ? 'step' : undefined}>
          <b>0{i + 1}</b> {s}
        </li>
      ))}
    </ol>
  );
}

/* ======================= S07 — Pilih Pelanggan ======================= */
export function OrderStepCustomer() {
  usePageTitle('Pilih Pelanggan');
  const navigate = useNavigate();
  const { draft, setCustomer } = useDraft();
  const [q, setQ] = useState(draft.customer?.nama?.split(' ')[0] || '');
  const dq = useDebounced(q.trim());
  const { loading, error, data, reload } = useAsync(() => pelanggan.list({ q: dq, size: 6 }), [dq]);
  const [err, setErr] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const sel = draft.customer;
  const location = useLocation();

  // Datang dari tombol "Pakai pelanggan ini" di halaman Tambah Pelanggan.
  const pakai = location.state?.pakaiPelanggan;
  useEffect(() => {
    if (!pakai) return;
    setCustomer(pakai);
    setQ(pakai.nama);
    setErr(false);
    navigate(location.pathname, { replace: true, state: null });
  }, [pakai]); // eslint-disable-line react-hooks/exhaustive-deps

  const others = (data?.items || []).filter((p) => p.id !== sel?.id);

  function next() {
    if (!sel) return setErr(true);
    navigate('/pesanan/baru/layanan');
  }

  return (
    <>
      <PageHead title="Pilih Pelanggan" desc="Buat pesanan baru · Langkah 1 dari 3" />
      <Stepper step={1} />
      <div className="grid-main-side">
        <Card title="Pilih pelanggan terdaftar">
          <TextField label="Cari nama atau telepon" placeholder="Ketik nama atau nomor telepon" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          <div className="pick-list">
            {sel && (
              <button className="pick-item selected" onClick={() => setCustomer(null)} aria-pressed="true" title="Klik untuk membatalkan pilihan">
                <div>
                  <div className="pick-name">{sel.nama}</div>
                  <div className="pick-meta">
                    {sel.telepon || 'Tanpa telepon'} · {sel.id}
                  </div>
                </div>
                <Check />
              </button>
            )}
            {loading && <Skeleton rows={2} />}
            {error && <ErrorState onRetry={reload} />}
            {data && !loading &&
              others.map((p) => (
                <div className="pick-item" key={p.id} onClick={() => { setCustomer(p); setErr(false); }} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setCustomer(p)}>
                  <span>
                    {p.nama} &nbsp;·&nbsp; {p.telepon || 'Tanpa telepon'}
                  </span>
                  <span className="btn btn-outline">Pilih</span>
                </div>
              ))}
            {data && !loading && data.total === 0 && (
              <EmptyState title="Tidak ada hasil" desc="Coba kata kunci lain atau tambah pelanggan." />
            )}
          </div>
          {err && <Alert type="warning" className="mt-16">Pilih pelanggan terdaftar untuk melanjutkan.</Alert>}
          <div className="row mt-20">
            <Button variant="outline" icon={Plus} onClick={() => setNewOpen(true)}>
              Tambah Pelanggan
            </Button>
            <span className="spacer" />
            <Button onClick={next}>Lanjut ke Layanan</Button>
          </div>
        </Card>
        <Card title="Pelanggan terpilih">
          {sel ? (
            <div className="stack" style={{ gap: 14 }}>
              <div className="t-16 strong" style={{ color: 'var(--dark)' }}>{sel.nama}</div>
              <div className="muted">{sel.telepon || 'Tanpa nomor telepon'}</div>
              <p className="muted">Periksa nama dan nomor telepon sebelum melanjutkan.</p>
              <Alert type="info">Pilih tepat satu pelanggan.</Alert>
            </div>
          ) : (
            <div className="stack" style={{ gap: 14 }}>
              <p className="muted">Belum ada pelanggan dipilih.</p>
              <Alert type="info">Pilih tepat satu pelanggan.</Alert>
            </div>
          )}
        </Card>
      </div>
      {newOpen && (
        <NewCustomerModal
          initialName={dq}
          onClose={() => setNewOpen(false)}
          onSaved={(p) => {
            setCustomer(p);
            setErr(false);
            setNewOpen(false);
            reload();
          }}
          onUse={(p) => {
            setCustomer(p);
            setQ(p.nama);
            setErr(false);
            setNewOpen(false);
          }}
        />
      )}
    </>
  );
}

function NewCustomerModal({ initialName, onClose, onSaved, onUse }) {
  const toast = useToast();
  const [form, setForm] = useState({ nama: /\d/.test(initialName) ? '' : initialName, telepon: /\d/.test(initialName) ? initialName : '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [phoneDup, setPhoneDup] = useState(null);
  const [nameDups, setNameDups] = useState(null);
  function showPhoneDup(p) {
    setPhoneDup(p);
    setErrors({ telepon: 'Nomor ini sudah terdaftar.' });
    setStatus(null);
  }
  async function save(e, { skipNameCheck = false } = {}) {
    e?.preventDefault();
    const errs = validateCustomer(form);
    setErrors(errs);
    if (errs.nama) return setStatus('Nama pelanggan wajib diisi.');
    if (errs.telepon) return setStatus(errs.telepon);
    setSaving(true);
    try {
      const { phone, names } = await findDuplicates(form);
      if (phone) {
        showPhoneDup(phone);
        setSaving(false);
        return;
      }
      if (names.length && !skipNameCheck) {
        setNameDups(names);
        setSaving(false);
        return;
      }
      setNameDups(null);
      const p = await pelanggan.create(form);
      toast(`Data ${p.nama} berhasil disimpan.`);
      onSaved(p);
    } catch (err) {
      const dup = phoneDuplicateFromError(err, form);
      if (dup) {
        setNameDups(null);
        showPhoneDup(dup);
      } else setStatus(err.fields ? err.message : 'Terjadi kendala. Silakan coba beberapa saat lagi.');
      setSaving(false);
    }
  }
  if (nameDups) {
    return (
      <NameDuplicateDialog
        matches={nameDups}
        form={form}
        saving={saving}
        onCancel={() => setNameDups(null)}
        onConfirm={() => save(null, { skipNameCheck: true })}
        onUse={onUse}
      />
    );
  }
  return (
    <Modal
      open
      onClose={saving ? undefined : onClose}
      eyebrow="New customer flow"
      title="Tambah pelanggan baru"
      desc="Simpan identitas sebelum memilih pelanggan."
      actions={
        <>
          <Button onClick={save} loading={saving}>Simpan Pelanggan</Button>
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
        </>
      }
    >
      <form className="stack" style={{ gap: 16 }} onSubmit={save} noValidate>
        <CustomerFormFields form={form} setForm={(f) => { setForm(f); setErrors({}); setStatus(null); setPhoneDup(null); }} errors={errors} disabled={saving} />
        {phoneDup && <PhoneDuplicateAlert dup={phoneDup} onUse={onUse} />}
        {status && <Alert type="danger">{status}</Alert>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

/* ======================= S08 — Rincian Layanan ======================= */
function parseQty(s) {
  const t = String(s).trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
  return Number(t);
}

export function OrderStepItems() {
  usePageTitle('Rincian Layanan');
  const navigate = useNavigate();
  const { draft, addItem, removeItem } = useDraft();
  const { loading, error, data, reload } = useAsync(() => layanan.list({ aktif: true }), []);
  const [jenis, setJenis] = useState('KILOAN');
  const [layananId, setLayananId] = useState('');
  const [qty, setQty] = useState('');
  const [qtyErr, setQtyErr] = useState(false);
  const [msg, setMsg] = useState(null);
  const [needItem, setNeedItem] = useState(false);
  const [toRemove, setToRemove] = useState(null);

  const opts = (data || []).filter((l) => l.jenis === jenis);
  const sel = opts.find((l) => l.id === layananId) || opts[0];
  const q = parseQty(qty);
  const validQty = sel && q > 0 && (sel.jenis === 'KILOAN' ? q <= 100 : Number.isInteger(q) && q <= 500);
  const subtotal = validQty ? Math.round(q * sel.tarif) : 0;
  const total = draft.items.reduce((a, b) => a + b.subtotal, 0);

  if (!draft.customer) return <Navigate to="/pesanan/baru" replace />;

  function add(e) {
    e?.preventDefault();
    if (!sel) return;
    if (!validQty) {
      setQtyErr(true);
      setMsg({
        type: 'danger',
        text: sel.jenis === 'KILOAN' ? 'Berat harus angka positif. Contoh: 2,5 kg.' : 'Jumlah barang harus bilangan bulat positif. Contoh: 2 buah.',
      });
      return;
    }
    if (draft.items.some((i) => i.layananId === sel.id)) {
      setMsg({ type: 'warning', text: `${sel.nama} sudah ada. Periksa rincian sebelum menambah lagi.` });
      return;
    }
    addItem({ key: Date.now(), layananId: sel.id, nama: sel.nama, jenis: sel.jenis, satuan: sel.satuan, kuantitas: q, tarif: sel.tarif, subtotal });
    setMsg({ type: 'success', text: `${angka(q)} ${sel.satuan} × ${rupiah(sel.tarif)} = ${rupiah(subtotal)}.` });
    setQty('');
    setNeedItem(false);
  }

  function review() {
    if (!draft.items.length) return setNeedItem(true);
    navigate('/pesanan/baru/review');
  }

  return (
    <>
      <PageHead title="Rincian Layanan" desc="Buat pesanan baru · Langkah 2 dari 3" />
      <Stepper step={2} />
      <div className="grid-half">
        <Card title="Detail layanan">
          {loading && <Skeleton rows={3} />}
          {error && <ErrorState onRetry={reload} />}
          {data && data.length === 0 && <EmptyState title="Belum ada layanan aktif" desc="Hubungi Admin untuk menambahkan layanan." />}
          {data && data.length > 0 && (
            <form className="stack" style={{ gap: 18 }} onSubmit={add} noValidate>
              <div className="segmented" role="tablist">
                {[['KILOAN', 'Kiloan (kg)'], ['SATUAN', 'Satuan (buah)']].map(([v, l]) => (
                  <button
                    type="button"
                    key={v}
                    role="tab"
                    aria-selected={jenis === v}
                    className={`btn btn-outline ${jenis === v ? 'on' : ''}`}
                    onClick={() => { setJenis(v); setLayananId(''); setQty(''); setQtyErr(false); setMsg(null); }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {opts.length === 0 ? (
                <Alert type="warning">Tidak ada layanan {jenis === 'KILOAN' ? 'kiloan' : 'satuan'} yang aktif.</Alert>
              ) : (
                <>
                  <SelectField
                    label="Layanan aktif"
                    options={opts.map((l) => ({ value: l.id, label: `${l.nama} · ${rupiah(l.tarif)}/${l.satuan}` }))}
                    value={sel?.id || ''}
                    onChange={(e) => { setLayananId(e.target.value); setMsg(null); }}
                  />
                  <div className="grid-2" style={{ gap: 16 }}>
                    <TextField
                      label={jenis === 'KILOAN' ? 'Berat (kg)' : 'Jumlah (buah)'}
                      required
                      inputMode="decimal"
                      placeholder={jenis === 'KILOAN' ? 'Contoh: 2,5' : 'Contoh: 2'}
                      value={qty}
                      error={qtyErr}
                      onChange={(e) => { setQty(e.target.value); setQtyErr(false); if (msg?.type === 'danger') setMsg(null); }}
                    />
                    <TextField label="Subtotal otomatis" value={rupiah(subtotal)} readOnly tabIndex={-1} />
                  </div>
                  <p className="t-12 muted" style={{ marginTop: -6 }}>
                    Tarif {rupiah(sel.tarif)}/{sel.satuan} · Contoh: {jenis === 'KILOAN' ? '2,5 kg' : '2 buah'} = {rupiah((jenis === 'KILOAN' ? 2.5 : 2) * sel.tarif)}
                  </p>
                  {msg && <Alert type={msg.type}>{msg.text}</Alert>}
                  <div>
                    <Button type="submit" variant="outline" icon={Plus}>
                      Tambah Rincian
                    </Button>
                  </div>
                </>
              )}
            </form>
          )}
        </Card>

        <Card title="Rincian pesanan" action={<span className="muted">{draft.items.length} layanan</span>}>
          <div className="stack" style={{ gap: 12 }}>
            <div className="t-12 muted">
              Pelanggan: <b style={{ color: 'var(--text)' }}>{draft.customer.nama}</b> · {draft.customer.id}
            </div>
            {draft.items.length === 0 && <p className="muted">Belum ada rincian. Tambahkan minimal satu layanan.</p>}
            {draft.items.map((i) => (
              <div className="line-item" key={i.key}>
                <div>
                  <div className="name">{i.nama}</div>
                  <div className="calc">
                    {angka(i.kuantitas)} {i.satuan} × {rupiah(i.tarif)}
                  </div>
                  <div className="sub">{rupiah(i.subtotal)}</div>
                </div>
                <Button variant="outline" onClick={() => setToRemove(i)}>
                  Hapus
                </Button>
              </div>
            ))}
            {needItem && <Alert type="warning">Minimal 1 rincian layanan diperlukan.</Alert>}
            <Link to="/pesanan/baru" className="btn btn-outline btn-block" style={{ justifyContent: 'flex-start' }}>
              Kembali
            </Link>
            <div className="total-line mt-8">
              Total tagihan <span>{rupiah(total)}</span>
            </div>
            <Button block onClick={review} aria-disabled={!draft.items.length}>
              Review Pesanan
            </Button>
          </div>
        </Card>
      </div>
      <ConfirmDialog
        open={!!toRemove}
        eyebrow="Remove confirmation"
        title="Hapus rincian ini?"
        desc={toRemove ? `${toRemove.nama} · ${angka(toRemove.kuantitas)} ${toRemove.satuan} · ${rupiah(toRemove.subtotal)}.` : ''}
        warning={toRemove ? `${toRemove.nama} · ${angka(toRemove.kuantitas)} ${toRemove.satuan} · ${rupiah(toRemove.subtotal)}.` : ''}
        danger
        onCancel={() => setToRemove(null)}
        onConfirm={() => {
          removeItem(toRemove.key);
          setToRemove(null);
          setMsg(null);
        }}
      />
    </>
  );
}

/* ======================= S09 — Review & Simpan ======================= */
export function OrderStepReview() {
  usePageTitle('Review Pesanan');
  const { user } = useAuth();
  const toast = useToast();
  const { draft, reset } = useDraft();
  const [saving, setSaving] = useState(false);
  const [dupWarn, setDupWarn] = useState(false);
  const [err, setErr] = useState(false);
  const [saved, setSaved] = useState(null);
  const busy = useRef(false);

  if (saved) return <OrderSaved order={saved} />;
  if (!draft.customer) return <Navigate to="/pesanan/baru" replace />;
  if (!draft.items.length) return <Navigate to="/pesanan/baru/layanan" replace />;
  const total = draft.items.reduce((a, b) => a + b.subtotal, 0);

  async function simpan() {
    if (busy.current) {
      setDupWarn(true);
      return;
    }
    busy.current = true;
    setSaving(true);
    setErr(false);
    try {
      const o = await pesanan.create({
        pelangganId: draft.customer.id,
        items: draft.items.map((i) => ({ layananId: i.layananId, kuantitas: i.kuantitas })),
      });
      toast(`Pesanan ${o.id} berhasil disimpan.`);
      setSaved(o);
      reset();
    } catch {
      setErr(true);
    } finally {
      busy.current = false;
      setSaving(false);
      setDupWarn(false);
    }
  }

  return (
    <>
      <PageHead title="Review Pesanan" desc="Buat pesanan baru · Langkah 3 dari 3" />
      <Stepper step={3} />
      <div className="stack">
        <Card>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div>
              <div className="t-12 muted">Pelanggan</div>
              <div className="t-20" style={{ color: 'var(--dark)', margin: '6px 0' }}>{draft.customer.nama}</div>
              <div className="muted">
                {draft.customer.telepon || 'Tanpa telepon'} · {draft.customer.id}
              </div>
            </div>
            <span className="spacer" />
            <div style={{ minWidth: 300 }}>
              <div className="kv"><span>Tanggal masuk</span><span>{tanggal(new Date())}</span></div>
              <div className="kv"><span>Petugas</span><span>{user.nama}</span></div>
            </div>
          </div>
        </Card>
        <Card title="Periksa rincian sebelum disimpan">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Layanan</th><th>Kuantitas</th><th>Tarif</th><th>Subtotal</th></tr>
              </thead>
              <tbody>
                {draft.items.map((i) => (
                  <tr key={i.key}>
                    <td>{i.nama}</td>
                    <td>{angka(i.kuantitas)} {i.satuan}</td>
                    <td className="num">{rupiah(i.tarif)}</td>
                    <td className="num strong">{rupiah(i.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row mt-16">
            <span className="muted">Total tagihan</span>
            <span className="spacer" />
            <span className="t-24" style={{ color: 'var(--dark)' }}>{rupiah(total)}</span>
          </div>
        </Card>
        {saving && !dupWarn && <Alert type="info">Permintaan sedang diproses.</Alert>}
        {dupWarn && <Alert type="info">Tunggu hingga penyimpanan selesai. Jangan kirim ulang.</Alert>}
        {err && <Alert type="danger">Terjadi kendala. Silakan coba beberapa saat lagi. Pesanan belum tersimpan.</Alert>}
        {!saving && !err && <Alert type="info">Setelah disimpan, rincian dan tarif menjadi catatan transaksi dan tidak dapat diubah.</Alert>}
        <div className="row row-end">
          <Link to="/pesanan/baru/layanan" className="btn btn-outline" aria-disabled={saving} onClick={(e) => saving && e.preventDefault()}>
            Kembali
          </Link>
          <Button onClick={simpan} loading={saving}>
            {err ? 'Coba lagi' : 'Simpan Pesanan'}
          </Button>
        </div>
      </div>
    </>
  );
}

function OrderSaved({ order }) {
  return (
    <>
      <PageHead title="Pesanan berhasil dibuat" desc={`ID pesanan ${order.id}. Status awal Diterima.`} />
      <Card>
        <div className="stack" style={{ gap: 16, maxWidth: 560 }}>
          <div><Badge status="DITERIMA" /></div>
          <Alert type="success">Pesanan {order.id} berhasil disimpan.</Alert>
          <div className="t-16 strong" style={{ color: 'var(--dark)' }}>
            {order.pelangganNama} · Total {rupiah(order.total)}
          </div>
          <div className="row">
            <Link to={`/pesanan/${order.id}`} className="btn btn-primary">Lihat Detail Pesanan</Link>
            <Link to={`/pembayaran?pesanan=${order.id}`} className="btn btn-outline">Catat Pembayaran</Link>
            <Link to="/pesanan/baru" className="btn btn-tonal">Buat Pesanan Lain</Link>
          </div>
        </div>
      </Card>
    </>
  );
}
