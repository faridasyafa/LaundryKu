import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { pelanggan, ERR } from '../api';
import { useAsync } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Button, Card, ConfirmDialog, ErrorState, Skeleton } from '../components/ui';
import CustomerFormFields, { validateCustomer } from '../components/CustomerFormFields';
import { useToast } from '../context/ToastContext';

/** S05 — Tambah / Edit Pelanggan
 *  state: default, focus, inline error, submitting, success, unsaved changes, possible duplicate, server error */
export default function CustomerForm() {
  const { id } = useParams();
  const isEdit = !!id;
  usePageTitle(isEdit ? 'Edit Pelanggan' : 'Tambah Pelanggan');
  const navigate = useNavigate();
  const toast = useToast();
  const nameRef = useRef(null);

  const loader = useAsync(() => (isEdit ? pelanggan.get(id) : Promise.resolve({ nama: '', telepon: '' })), [id]);
  const [initial, setInitial] = useState(null);
  const [form, setForm] = useState({ nama: '', telepon: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null); // {type, message}
  const [saving, setSaving] = useState(false);
  const [dupAck, setDupAck] = useState(false);
  const [saved, setSaved] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    if (loader.data) {
      const f = { nama: loader.data.nama || '', telepon: loader.data.telepon || '' };
      setInitial(f);
      setForm(f);
      setTimeout(() => nameRef.current?.focus(), 0);
    }
  }, [loader.data]);

  const dirty = initial && (form.nama !== initial.nama || form.telepon !== initial.telepon);

  function change(f) {
    setForm(f);
    setErrors({});
    if (status?.type !== 'info') setStatus(null);
    setDupAck(false);
  }

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    const errs = validateCustomer(form);
    setErrors(errs);
    if (errs.nama) return setStatus({ type: 'danger', message: 'Nama pelanggan wajib diisi.' });
    if (errs.telepon) return setStatus({ type: 'danger', message: errs.telepon });

    setSaving(true);
    setStatus({ type: 'info', message: 'Permintaan sedang diproses.' });
    try {
      if (!dupAck) {
        const dups = await pelanggan.cekDuplikat({ nama: form.nama.trim(), telepon: form.telepon.trim(), exceptId: id });
        if (dups.length) {
          const d = dups[0];
          setDupAck(true);
          setStatus({
            type: 'warning',
            message: `Data serupa ditemukan: ${d.id} · ${d.nama}${d.telepon ? ' · ' + d.telepon : ''}. Periksa sebelum melanjutkan, lalu tekan Simpan sekali lagi bila memang data baru.`,
          });
          setSaving(false);
          return;
        }
      }
      const res = isEdit ? await pelanggan.update(id, form) : await pelanggan.create(form);
      setSaved(res);
      setInitial({ nama: res.nama, telepon: res.telepon });
      setStatus(null);
      toast(`Data ${res.nama} berhasil disimpan.`);
    } catch (err) {
      if (err.code === ERR.VALIDATION && err.fields) {
        setErrors(err.fields);
        setStatus({ type: 'danger', message: err.message });
      } else {
        setStatus({ type: 'danger', message: 'Terjadi kendala. Silakan coba beberapa saat lagi.', retry: true });
      }
    } finally {
      setSaving(false);
    }
  }

  function cancel() {
    if (dirty && !saved) setConfirmLeave(true);
    else navigate('/pelanggan');
  }

  return (
    <>
      <PageHead
        title={isEdit ? 'Edit Pelanggan' : 'Tambah Pelanggan'}
        desc={isEdit ? `Perbarui data ${loader.data?.nama || 'pelanggan'}.` : 'Lengkapi identitas pelanggan baru.'}
      />
      <div className="grid-main-side">
        <Card title={saved ? 'Pelanggan tersimpan' : 'Identitas pelanggan'}>
          {loader.loading && <Skeleton rows={3} />}
          {loader.error && <ErrorState onRetry={loader.reload} />}

          {saved && (
            <div className="stack" style={{ gap: 16 }}>
              <Alert type="success">
                {saved.id} · {saved.nama}
                {saved.telepon ? ` · ${saved.telepon}` : ''}
              </Alert>
              <div className="row">
                <Link to="/pelanggan" className="btn btn-outline">Kembali ke daftar</Link>
                {!isEdit && (
                  <Button variant="tonal" onClick={() => { setSaved(null); setForm({ nama: '', telepon: '' }); setInitial({ nama: '', telepon: '' }); }}>
                    Tambah lagi
                  </Button>
                )}
              </div>
            </div>
          )}

          {loader.data && !saved && (
            <form className="stack" style={{ gap: 18 }} onSubmit={submit} noValidate>
              <p className="muted">
                {isEdit ? `ID pelanggan ${id}. Data transaksi lama tetap terjaga.` : 'ID pelanggan dibuat otomatis setelah data disimpan.'}
              </p>
              <CustomerFormFields form={form} setForm={change} errors={errors} disabled={saving} inputRef={nameRef} />
              {status && <Alert type={status.type}>{status.message}</Alert>}
              <div className="row row-end">
                <Button variant="outline" onClick={cancel} disabled={saving}>
                  Batal
                </Button>
                <Button type="submit" loading={saving}>
                  {status?.retry ? 'Coba lagi' : 'Simpan Pelanggan'}
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card title="Data yang rapi, layanan lebih mudah">
          <div className="stack muted" style={{ gap: 14 }}>
            <p>Nama wajib diisi.</p>
            <p>Periksa nomor telepon sebelum menyimpan.</p>
            <p>Jika data mirip ditemukan, periksa dahulu untuk menghindari duplikasi.</p>
            <Alert type="info">Data transaksi lama tetap terjaga.</Alert>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmLeave}
        eyebrow="Unsaved changes"
        title="Keluar tanpa menyimpan?"
        desc="Perubahan data belum disimpan."
        warning="Perubahan data belum disimpan."
        danger
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => navigate('/pelanggan')}
      />
    </>
  );
}
