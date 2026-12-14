import { pelanggan, ERR } from '../api';
import { Alert, Button, Modal } from './ui';

/**
 * Pencegahan duplikat pelanggan (dipakai di S05 Tambah/Edit Pelanggan dan modal pelanggan baru S07).
 * - Nomor telepon sama  -> DITOLAK. Tampilkan pemilik nomor + tombol "Pakai pelanggan ini".
 * - Nama sama (telepon beda / kosong) -> BOLEH disimpan setelah peringatan + konfirmasi.
 */
const digits = (s) => String(s ?? '').replace(/\D/g, '');
const norm = (s) => String(s ?? '').toLowerCase().trim();

export async function findDuplicates(form, exceptId) {
  const dups = await pelanggan.cekDuplikat({ nama: form.nama.trim(), telepon: form.telepon.trim(), exceptId });
  const d = digits(form.telepon);
  const phone = d ? dups.find((p) => digits(p.telepon) === d) || null : null;
  const names = dups.filter((p) => p.id !== phone?.id && norm(p.nama) === norm(form.nama));
  return { phone, names };
}

/** Ambil data pelanggan pemilik nomor dari error 409 server (cadangan bila cek awal terlewat). */
export function phoneDuplicateFromError(err, form) {
  if (err?.code !== ERR.DUPLICATE || !err.fields?.pelangganId) return null;
  return { id: err.fields.pelangganId, nama: err.fields.pelangganNama, telepon: form.telepon.trim() };
}

export function phoneDuplicateMessage(p) {
  return `Nomor ${p.telepon} sudah terdaftar atas nama ${p.nama} (${p.id}).`;
}

/** Alert merah: nomor sudah dipakai pelanggan lain. */
export function PhoneDuplicateAlert({ dup, onUse, useLabel = 'Pakai pelanggan ini' }) {
  return (
    <Alert type="danger">
      <div className="dup-box">
        <span>
          {phoneDuplicateMessage(dup)} Satu nomor hanya untuk satu pelanggan.
        </span>
        {onUse && (
          <div>
            <Button variant="outline" size="sm" onClick={() => onUse(dup)}>
              {useLabel}
            </Button>
          </div>
        )}
      </div>
    </Alert>
  );
}

/** Dialog peringatan nama kembar: boleh tetap simpan, atau pakai pelanggan yang sudah ada. */
export function NameDuplicateDialog({ matches, form, saving, onCancel, onConfirm, onUse }) {
  if (!matches?.length) return null;
  return (
    <Modal
      open
      onClose={saving ? undefined : onCancel}
      eyebrow="Possible duplicate"
      title="Nama ini sudah terdaftar"
      desc={`Sudah ada ${matches.length} pelanggan bernama "${form.nama.trim()}". Pastikan ini orang yang berbeda.`}
      actions={
        <>
          <Button variant="outline" onClick={onCancel} disabled={saving}>
            Periksa lagi
          </Button>
          <Button onClick={onConfirm} loading={saving}>
            Ya, Tetap Simpan
          </Button>
        </>
      }
    >
      <div className="pick-list">
        {matches.map((p) => (
          <div className="pick-item" key={p.id}>
            <span>
              <b>{p.nama}</b> &nbsp;·&nbsp; {p.telepon || 'Tanpa telepon'} &nbsp;·&nbsp; {p.id}
            </span>
            {onUse && (
              <Button variant="outline" size="sm" onClick={() => onUse(p)} disabled={saving}>
                Pakai pelanggan ini
              </Button>
            )}
          </div>
        ))}
      </div>
      <Alert type="warning">
        {form.telepon.trim() ? `Nomor ${form.telepon.trim()} berbeda dengan data di atas.` : 'Nomor telepon dikosongkan, jadi sulit membedakan pelanggan.'} Simpan sebagai pelanggan baru hanya bila memang orang yang berbeda.
      </Alert>
    </Modal>
  );
}
