import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { pelanggan, ERR } from '../api';
import { useAsync } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Button, Card, ConfirmDialog, ErrorState, Skeleton } from '../components/ui';
import CustomerFormFields, { validateCustomer } from '../components/CustomerFormFields';
import { useToast } from '../context/ToastContext';
import { findDuplicates, NameDuplicateDialog, PhoneDuplicateAlert, phoneDuplicateFromError } from '../components/CustomerDuplicate';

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
  const [phoneDup, setPhoneDup] = useState(null); // pelanggan pemilik nomor yang sama
  const [nameDups, setNameDups] = useState(null); // pelanggan dengan nama sama (perlu konfirmasi)
  const [saved, setSaved] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    if (loader.data) {
      const f = { nama: loader.data.nama || '', telepon: loader.data.telepon || '' };
      setInitial(f);
      setForm(f);
      setPhoneDup(null);
      setSaved(null);
      setTimeout(() => nameRef.current?.focus(), 0);
    }
  }, [loader.data]);

  const dirty = initial && (form.nama !== initial.nama || form.telepon !== initial.telepon);

  function change(f) {
    setForm(f);
    setErrors({});
    if (status?.type !== 'info') setStatus(null);
    setPhoneDup(null);
  }

  function showPhoneDup(p) {
    setPhoneDup(p);
    setErrors({ telepon: 'Nomor ini sudah terdaftar.' });
    setStatus(null);
  }

  // "Pakai pelanggan ini": langsung buat pesanan untuk pelanggan yang sudah terdaftar.
  function pakaiPelanggan(p) {
    navigate('/pesanan/baru', { state: { pakaiPelanggan: p } });
  }

  async function submit(e, { skipNameCheck = false } = {}) {
    e?.preventDefault();
    if (saving) return;
    const errs = validateCustomer(form);
    setErrors(errs);
    if (errs.nama) return setStatus({ type: 'danger', message: 'Nama pelanggan wajib diisi.' });
    if (errs.telepon) return setStatus({ type: 'danger', message: errs.telepon });

    setSaving(true);
    setStatus({ type: 'info', message: 'Permintaan sedang diproses.' });
    try {
      const { phone, names } = await findDuplicates(form, id);
      if (phone) {
        showPhoneDup(phone);
        setSaving(false);
        return;
      }
      if (names.length && !skipNameCheck) {
        setNameDups(names);
        setStatus(null);
        setSaving(false);
        return;
      }
      setNameDups(null);
      const res = isEdit ? await pelanggan.update(id, form) : await pelanggan.create(form);
      setSaved(res);
      setInitial({ nama: res.nama, telepon: res.telepon });
      setStatus(null);
      toast(`Data ${res.nama} berhasil disimpan.`);
    } catch (err) {
      const dup = phoneDuplicateFromError(err, form);
      if (dup) {
        setNameDups(null);
        showPhoneDup(dup);
      } else if (err.code === ERR.VALIDATION && err.fields) {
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
                {isEdit ? `ID pelanggan ${id}. Perubahan ikut diperbarui di semua pesanan pelanggan ini.` : 'ID pelanggan dibuat otomatis setelah data disimpan.'}
              </p>
              <CustomerFormFields form={form} setForm={change} errors={errors} disabled={saving} inputRef={nameRef} />
              {phoneDup && (
                isEdit ? (
                  <PhoneDuplicateAlert dup={phoneDup} onUse={(p) => navigate(`/pelanggan/${p.id}/edit`)} useLabel="Lihat data pelanggan ini" />
                ) : (
                  <PhoneDuplicateAlert dup={phoneDup} onUse={pakaiPelanggan} />
                )
              )}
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
            <p>Satu nomor telepon hanya untuk satu pelanggan. Nama yang sama tetap boleh, setelah dikonfirmasi.</p>
            <Alert type="info">Perubahan nama atau telepon langsung tampil di Dashboard, Pesanan, dan Riwayat. Nominal transaksi lama tidak berubah.</Alert>
          </div>
        </Card>
      </div>

      <NameDuplicateDialog
        matches={nameDups}
        form={form}
        saving={saving}
        onCancel={() => setNameDups(null)}
        onConfirm={() => submit(null, { skipNameCheck: true })}
        onUse={isEdit ? null : pakaiPelanggan}
      />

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
