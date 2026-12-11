import { TextField } from './ui';

/** Field identitas pelanggan (dipakai di S05 dan alur pelanggan baru S07). */
export default function CustomerFormFields({ form, setForm, errors, disabled, inputRef }) {
  return (
    <>
      <TextField
        label="Nama pelanggan"
        required
        placeholder="Contoh: Siti Aminah"
        value={form.nama}
        onChange={(e) => setForm({ ...form, nama: e.target.value })}
        error={errors.nama}
        disabled={disabled}
        inputRef={inputRef}
        maxLength={80}
      />
      <TextField
        label="Nomor telepon (opsional)"
        placeholder="Contoh: 0812-3456-7890"
        inputMode="tel"
        value={form.telepon}
        onChange={(e) => setForm({ ...form, telepon: e.target.value.replace(/[^\d\-+ ]/g, '') })}
        error={errors.telepon}
        hint="Gunakan nomor aktif agar pelanggan mudah dihubungi."
        disabled={disabled}
        maxLength={20}
      />
    </>
  );
}

export function validateCustomer(form) {
  const e = {};
  if (!form.nama.trim()) e.nama = true;
  const d = form.telepon.replace(/\D/g, '');
  if (form.telepon.trim() && !/^0\d{9,13}$/.test(d)) e.telepon = 'Nomor telepon tidak valid. Contoh: 0812-3456-7890.';
  return e;
}
