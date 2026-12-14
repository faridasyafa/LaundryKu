import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Plus, X } from 'lucide-react';
import { layanan, ERR } from '../api';
import { useAsync } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Badge, Button, Card, EmptyState, ErrorState, Modal, SelectField, Skeleton, TextField } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { formatThousands, parseRupiah, rupiah } from '../utils/format';

const JENIS = [
  { value: 'KILOAN', label: 'Kiloan · kg' },
  { value: 'SATUAN', label: 'Satuan · buah' },
];

/** S06 — Layanan & Tarif (Admin) — state: empty, modal create, modal edit, validation, success, inactive */
export default function Services() {
  usePageTitle('Layanan & Tarif');
  const toast = useToast();
  const { loading, error, data, reload } = useAsync(() => layanan.list(), []);
  const [modal, setModal] = useState(null); // {mode, item}

  const kiloan = data?.find((l) => l.jenis === 'KILOAN' && l.aktif);
  const satuan = data?.find((l) => l.jenis === 'SATUAN' && l.aktif);
  const tambah = (
    <Button icon={Plus} onClick={() => setModal({ mode: 'create' })}>
      Tambah Layanan
    </Button>
  );

  return (
    <>
      <PageHead title="Layanan & Tarif" desc="Kelola layanan dan tarif aktif untuk pesanan baru." action={tambah} />
      {loading && <Card><Skeleton rows={3} /></Card>}
      {error && <Card title="Layanan gagal dimuat"><ErrorState onRetry={reload} /></Card>}
      {data && data.length === 0 && (
        <Card title="Belum ada layanan">
          <EmptyState title="Belum ada layanan" desc="Tambahkan layanan agar pesanan dapat dibuat." action={tambah} />
        </Card>
      )}
      {data && data.length > 0 && (
        <div className="stack">
          <div className="grid-2">
            {[['Layanan Kiloan', kiloan, 2.5], ['Layanan Satuan', satuan, 1]].map(([title, l, q]) => (
              <Card key={title} className="svc-card" title={title} action={l ? <Badge status="AKTIF" /> : <Badge status="NONAKTIF" />}>
                {l ? (
                  <>
                    <div className="t-16" style={{ marginTop: -8 }}>
                      <InlineName item={l} onSaved={(msg) => { toast(msg); reload(); }} />
                    </div>
                    <div className="price">
                      {rupiah(l.tarif)} / {l.satuan}
                    </div>
                    <div className="example">
                      <small>Contoh perhitungan</small>
                      <b>
                        {String(q).replace('.', ',')} {l.satuan} × {rupiah(l.tarif)} = {rupiah(q * l.tarif)}
                      </b>
                    </div>
                    <Button variant="outline" onClick={() => setModal({ mode: 'edit', item: l })}>
                      Edit layanan
                    </Button>
                  </>
                ) : (
                  <p className="muted">Belum ada layanan aktif untuk jenis ini.</p>
                )}
              </Card>
            ))}
          </div>
          <Card>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Nama layanan</th>
                    <th>Jenis</th>
                    <th>Tarif</th>
                    <th>Satuan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((l) => (
                    <tr key={l.id}>
                      <td className="strong">{l.id}</td>
                      <td><InlineName item={l} onSaved={(msg) => { toast(msg); reload(); }} /></td>
                      <td>{l.jenis === 'KILOAN' ? 'Kiloan' : 'Satuan'}</td>
                      <td className="num">{rupiah(l.tarif)}</td>
                      <td>{l.satuan}</td>
                      <td><Badge status={l.aktif ? 'AKTIF' : 'NONAKTIF'} /></td>
                      <td>
                        <Button variant="outline" onClick={() => setModal({ mode: 'edit', item: l })}>
                          Kelola
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Alert type="info">Perubahan tarif hanya berlaku untuk pesanan baru. Tarif transaksi lama tetap tersimpan.</Alert>
        </div>
      )}

      {modal && (
        <ServiceModal
          key={modal.item?.id || 'new'}
          mode={modal.mode}
          item={modal.item}
          onClose={() => setModal(null)}
          onSaved={(msg) => {
            setModal(null);
            toast(msg);
            reload();
          }}
        />
      )}
    </>
  );
}

/** Edit nama layanan langsung di tempat (tanpa modal). Enter = simpan, Esc = batal. */
function InlineName({ item, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(item.nama);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  function start() {
    setValue(item.nama);
    setError(null);
    setEditing(true);
  }
  function cancel() {
    if (saving) return;
    setEditing(false);
    setError(null);
  }
  async function save() {
    const nama = value.trim();
    if (!nama) return setError('Nama layanan wajib diisi.');
    if (nama === item.nama) return cancel();
    setSaving(true);
    setError(null);
    try {
      await layanan.update(item.id, { nama });
      setEditing(false);
      onSaved(`Nama layanan diubah menjadi ${nama}.`);
    } catch (err) {
      setError(err.code === ERR.VALIDATION ? err.message : 'Terjadi kendala. Silakan coba beberapa saat lagi.');
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <span className="inline-name">
        <span>{item.nama}</span>
        <button type="button" className="inline-icon" onClick={start} title="Ubah nama layanan" aria-label={`Ubah nama ${item.nama}`}>
          <Pencil />
        </button>
      </span>
    );
  }
  return (
    <span className="inline-edit">
      <span className="inline-edit-row">
        <input
          ref={inputRef}
          className={`input input-sm ${error ? 'is-invalid' : ''}`}
          value={value}
          maxLength={60}
          disabled={saving}
          aria-label="Nama layanan"
          onChange={(e) => { setValue(e.target.value); setError(null); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); save(); }
            if (e.key === 'Escape') { e.preventDefault(); cancel(); }
          }}
        />
        <button type="button" className="inline-icon ok" onClick={save} disabled={saving} title="Simpan (Enter)" aria-label="Simpan nama">
          <Check />
        </button>
        <button type="button" className="inline-icon" onClick={cancel} disabled={saving} title="Batal (Esc)" aria-label="Batal">
          <X />
        </button>
      </span>
      {error && <span className="field-error">{error}</span>}
    </span>
  );
}

function ServiceModal({ mode, item, onClose, onSaved }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState({
    nama: item?.nama || '',
    jenis: item?.jenis || 'KILOAN',
    tarif: item ? formatThousands(item.tarif) : '',
    aktif: item?.aktif ?? true,
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  async function save(nextAktif = form.aktif) {
    const tarif = parseRupiah(form.tarif);
    const errs = {};
    if (!form.nama.trim()) errs.nama = 'Nama layanan wajib diisi.';
    if (!(tarif > 0)) errs.tarif = true;
    setErrors(errs);
    if (errs.nama) return setStatus({ type: 'danger', message: 'Nama layanan wajib diisi.' });
    if (errs.tarif) return setStatus({ type: 'danger', message: 'Tarif wajib lebih besar dari Rp0.' });
    setSaving(true);
    setStatus(null);
    try {
      const body = { nama: form.nama, jenis: form.jenis, tarif, aktif: nextAktif };
      if (isEdit) await layanan.update(item.id, body);
      else await layanan.create(body);
      onSaved(
        isEdit
          ? nextAktif !== item.aktif
            ? nextAktif ? 'Layanan diaktifkan kembali.' : 'Layanan dinonaktifkan.'
            : 'Tarif aktif berhasil diperbarui.'
          : 'Layanan berhasil ditambahkan.',
      );
    } catch (err) {
      if (err.code === ERR.VALIDATION) setStatus({ type: 'danger', message: err.message });
      else setStatus({ type: 'danger', message: 'Terjadi kendala. Silakan coba beberapa saat lagi.' });
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={saving ? undefined : onClose}
      eyebrow={isEdit ? 'Modal edit' : 'Modal create'}
      title={isEdit ? 'Edit layanan' : 'Tambah layanan'}
      desc={isEdit ? 'Tarif baru hanya berlaku untuk pesanan berikutnya.' : 'Tarif wajib lebih besar dari nol.'}
      actions={
        <>
          <Button onClick={() => save()} loading={saving}>
            Simpan Layanan
          </Button>
          {isEdit && (
            <Button variant={form.aktif ? 'outline' : 'tonal'} onClick={() => save(!form.aktif)} disabled={saving}>
              {form.aktif ? 'Nonaktifkan' : 'Aktifkan kembali'}
            </Button>
          )}
        </>
      }
    >
      {isEdit && !item.aktif && (
        <>
          <div><Badge status="NONAKTIF" /></div>
          <Alert type="warning">Tidak ditampilkan pada pilihan pesanan baru. Transaksi lama tetap tersimpan.</Alert>
        </>
      )}
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="stack" style={{ gap: 16 }} noValidate>
        <TextField
          label="Nama layanan"
          required
          placeholder="Cuci + Setrika"
          value={form.nama}
          error={errors.nama}
          onChange={(e) => setForm({ ...form, nama: e.target.value })}
          disabled={saving}
        />
        <SelectField
          label="Jenis & satuan"
          options={JENIS}
          value={form.jenis}
          onChange={(e) => setForm({ ...form, jenis: e.target.value })}
          disabled={saving}
        />
        <TextField
          label="Tarif (Rp)"
          required
          inputMode="numeric"
          placeholder="7.000"
          value={form.tarif}
          error={errors.tarif}
          onChange={(e) => setForm({ ...form, tarif: formatThousands(parseRupiah(e.target.value)) })}
          disabled={saving}
        />
        {status && <Alert type={status.type}>{status.message}</Alert>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
