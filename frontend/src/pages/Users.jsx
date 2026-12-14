import { useState } from 'react';
import { Plus } from 'lucide-react';
import { users, ERR } from '../api';
import { useAsync, useDebounced } from '../utils/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Modal, Pagination, PasswordField, SearchInput, SelectField, Skeleton, TextField } from '../components/ui';
import { tanggal } from '../utils/format';

const SIZE = 5;
const ROLES = [
  { value: 'PETUGAS', label: 'Petugas' },
  { value: 'ADMIN', label: 'Admin' },
];

/** S14 — Manajemen User (Admin) — state: create, duplicate username, deactivate confirmation, inactive badge */
export default function Users() {
  usePageTitle('Manajemen User');
  const toast = useToast();
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q.trim());
  const { loading, error, data, reload } = useAsync(() => users.list({ q: dq, page, size: SIZE }), [dq, page]);
  const [modal, setModal] = useState(null);
  const [deact, setDeact] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deactErr, setDeactErr] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleteErr, setDeleteErr] = useState(null);

  async function hapus() {
    setBusy(true);
    setDeleteErr(null);
    try {
      await users.remove(toDelete.id);
      toast(`Akun ${toDelete.nama} dihapus.`);
      setToDelete(null);
      setModal(null);
      if (data?.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      setDeleteErr(e.code === ERR.VALIDATION ? e.message : 'Terjadi kendala. Silakan coba beberapa saat lagi.');
    } finally {
      setBusy(false);
    }
  }

  async function setAktif(u, aktif) {
    setBusy(true);
    setDeactErr(null);
    try {
      await users.setAktif(u.id, aktif);
      toast(aktif ? `Akun ${u.nama} aktif kembali.` : `Akun ${u.nama} dinonaktifkan.`);
      setDeact(null);
      setModal(null);
      reload();
    } catch (e) {
      setDeactErr(e.code === ERR.VALIDATION ? e.message : 'Terjadi kendala. Silakan coba beberapa saat lagi.');
    } finally {
      setBusy(false);
    }
  }

  const tambah = <Button icon={Plus} onClick={() => setModal({ mode: 'create' })}>Tambah User</Button>;

  return (
    <>
      <PageHead title="Manajemen User" desc="Kelola akses akun internal LaundryKu." action={tambah} />
      <Card>
        <div className="toolbar">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nama atau username..." />
        </div>
        {loading && <Skeleton rows={4} />}
        {error && <ErrorState onRetry={reload} />}
        {data && data.total === 0 && <EmptyState title={dq ? 'User tidak ditemukan' : 'Belum ada user'} desc={dq ? 'Coba nama atau username lain.' : 'Tambahkan akun Petugas pertama.'} />}
        {data && data.total > 0 && !loading && (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Nama</th><th>Username</th><th>Role</th><th>Status</th><th>Dibuat</th><th>Aksi</th></tr></thead>
                <tbody>
                  {data.items.map((u) => (
                    <tr key={u.id}>
                      <td className="strong">{u.nama}{u.id === me.id && <span className="muted t-12"> (kamu)</span>}</td>
                      <td>{u.username}</td>
                      <td>{u.role === 'ADMIN' ? 'Admin' : 'Petugas'}</td>
                      <td><Badge status={u.aktif ? 'AKTIF' : 'NONAKTIF'} /></td>
                      <td>{tanggal(u.dibuat)}</td>
                      <td><Button variant="outline" onClick={() => setModal({ mode: 'edit', item: u })}>Kelola</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span>Menampilkan {data.items.length} dari {data.total} data</span>
              <Pagination page={data.page} total={data.total} size={SIZE} onChange={setPage} />
            </div>
          </>
        )}
      </Card>
      <Alert type="info" className="mt-20">Hanya Admin yang dapat mengelola akun. Akun nonaktif tidak dapat masuk.</Alert>

      {modal && (
        <UserModal
          key={modal.item?.id || 'new'}
          mode={modal.mode}
          item={modal.item}
          isSelf={modal.item?.id === me.id}
          onClose={() => setModal(null)}
          onSaved={(msg) => { setModal(null); toast(msg); reload(); }}
          onDeactivate={() => { setDeactErr(null); setDeact(modal.item); }}
          onActivate={() => setAktif(modal.item, true)}
          onDelete={() => { setDeleteErr(null); setToDelete(modal.item); }}
          busy={busy}
        />
      )}
      <ConfirmDialog
        open={!!deact}
        eyebrow="Deactivate confirmation"
        title="Nonaktifkan akun ini?"
        desc={deact ? `${deact.nama} · ${deact.username} · ${deact.role === 'ADMIN' ? 'Admin' : 'Petugas'}.` : ''}
        warning={deact ? `${deact.nama} tidak akan dapat masuk setelah dinonaktifkan.` : ''}
        error={deactErr}
        confirmLabel="Ya, Nonaktifkan"
        danger
        loading={busy}
        onCancel={() => setDeact(null)}
        onConfirm={() => setAktif(deact, false)}
      />
      <ConfirmDialog
        open={!!toDelete}
        eyebrow="Hapus akun"
        title="Hapus akun ini secara permanen?"
        desc={toDelete ? `${toDelete.nama} · ${toDelete.username} · ${toDelete.role === 'ADMIN' ? 'Admin' : 'Petugas'}.` : ''}
        warning={toDelete ? `Akun ${toDelete.nama} tidak bisa dipulihkan. Nama petugas di riwayat pesanan tetap tersimpan. Kalau hanya ingin memblokir sementara, pilih Nonaktifkan.` : ''}
        error={deleteErr}
        confirmLabel="Ya, Hapus Akun"
        danger
        loading={busy}
        onCancel={() => setToDelete(null)}
        onConfirm={hapus}
      />
    </>
  );
}

function UserModal({ mode, item, isSelf, onClose, onSaved, onDeactivate, onActivate, onDelete, busy }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState({ nama: item?.nama || '', username: item?.username || '', password: '', role: item?.role || 'PETUGAS' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: null }); setStatus(null); };

  async function save(e) {
    e?.preventDefault();
    const errs = {};
    if (!form.nama.trim()) errs.nama = 'Nama wajib diisi.';
    if (!form.username.trim()) errs.username = 'Username wajib diisi.';
    else if (!/^[a-z0-9._]{3,30}$/.test(form.username.trim())) errs.username = 'Gunakan 3–30 huruf kecil, angka, titik atau garis bawah.';
    if (!isEdit && !form.password) errs.password = 'Password awal wajib diisi.';
    else if (form.password && form.password.length < 8) errs.password = 'Password minimal 8 karakter.';
    setErrors(errs);
    if (Object.keys(errs).length) return setStatus({ type: 'danger', message: Object.values(errs)[0] });
    setSaving(true);
    try {
      const body = { ...form, username: form.username.trim() };
      if (isEdit) await users.update(item.id, body);
      else await users.create(body);
      onSaved(isEdit ? `Akun ${form.nama} diperbarui.` : `Akun ${form.nama} berhasil dibuat.`);
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      setStatus({ type: 'danger', message: err.code === ERR.SERVER ? 'Terjadi kendala. Silakan coba beberapa saat lagi.' : err.message });
      setSaving(false);
    }
  }

  const dupUsername = errors.username === 'Username sudah digunakan.';
  return (
    <Modal
      open
      onClose={saving || busy ? undefined : onClose}
      eyebrow={dupUsername ? 'Duplicate username' : isEdit ? 'Kelola akun' : 'Create'}
      title={dupUsername ? 'Username sudah digunakan' : isEdit ? item.nama : 'Tambah akun Petugas'}
      desc={dupUsername ? 'Pilih username lain untuk akun baru.' : isEdit ? `${item.username} · ${item.role === 'ADMIN' ? 'Admin' : 'Petugas'}` : 'Akun internal dibuat oleh Admin.'}
      actions={
        <>
          <Button onClick={save} loading={saving}>Simpan User</Button>
          {isEdit && item.aktif && !isSelf && <Button variant="danger" onClick={onDeactivate} disabled={saving}>Nonaktifkan</Button>}
          {isEdit && !item.aktif && <Button variant="outline" onClick={onActivate} loading={busy}>Aktifkan kembali</Button>}
          {isEdit && !isSelf && <Button variant="danger-outline" onClick={onDelete} disabled={saving || busy}>Hapus Akun</Button>}
        </>
      }
    >
      {isEdit && !item.aktif && (
        <>
          <div><Badge status="NONAKTIF" /></div>
          <Alert type="warning">{item.nama} · {item.username} · tidak dapat masuk sampai diaktifkan kembali.</Alert>
        </>
      )}
      <form className="stack" style={{ gap: 16 }} onSubmit={save} noValidate>
        <TextField label="Nama" required placeholder="Nadia Putri" value={form.nama} onChange={set('nama')} error={errors.nama} disabled={saving} />
        <TextField label="Username" required placeholder="nadia.petugas" value={form.username} onChange={(e) => set('username')({ target: { value: e.target.value.toLowerCase() } })} error={errors.username} disabled={saving} autoComplete="off" />
        <PasswordField label={isEdit ? 'Password baru (opsional)' : 'Password awal'} required={!isEdit} placeholder={isEdit ? 'Kosongkan bila tidak diubah' : 'Minimal 8 karakter'} value={form.password} onChange={set('password')} error={errors.password} disabled={saving} autoComplete="new-password" />
        <SelectField label="Role" options={ROLES} value={form.role} onChange={set('role')} disabled={saving || isSelf} />
        <p className="t-12 strong" style={{ color: 'var(--primary)' }}>
          Role: {form.role === 'ADMIN' ? 'Admin' : 'Petugas'} · {isEdit ? (item.aktif ? 'Aktif' : 'Nonaktif') : 'Aktif'}
        </p>
        {status && <Alert type={status.type}>{status.message}</Alert>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
