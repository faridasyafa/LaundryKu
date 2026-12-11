/* Komponen UI sesuai halaman Design System & Komponen operasional di Figma. */
import { useEffect, useId, useRef, useState } from 'react';
import {
  Check, Clock, Info, CircleAlert, Eye, EyeOff, Search, ChevronLeft, ChevronRight, X, LoaderCircle,
} from 'lucide-react';

/* ---------------- Button ---------------- */
export function Button({ variant = 'primary', size, block, loading, icon: Icon, children, className = '', ...rest }) {
  const cls = ['btn', `btn-${variant}`, size === 'sm' && 'btn-sm', block && 'btn-block', className].filter(Boolean).join(' ');
  return (
    <button type="button" className={cls} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Clock aria-hidden /> : Icon ? <Icon aria-hidden /> : null}
      {loading ? (typeof loading === 'string' ? loading : 'Memproses...') : children}
    </button>
  );
}

/* ---------------- TextField ---------------- */
export function TextField({ label, required, error, hint, iconLeft: IconLeft, className = '', inputRef, ...rest }) {
  const id = useId();
  return (
    <div className={`field ${error ? 'is-invalid' : ''} ${className}`}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
          {required && ' *'}
        </label>
      )}
      <div className="input-wrap">
        {IconLeft && <span className="input-icon-left"><IconLeft /></span>}
        <input
          id={id}
          ref={inputRef}
          className={`input ${IconLeft ? 'has-icon-left' : ''}`}
          aria-invalid={!!error}
          aria-describedby={error ? id + '-err' : undefined}
          {...rest}
        />
      </div>
      {error && (
        <span className="field-error" id={id + '-err'}>
          {error === true ? 'Periksa kembali isian ini.' : error}
        </span>
      )}
      {!error && hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function PasswordField({ label, required, error, ...rest }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div className={`field ${error ? 'is-invalid' : ''}`}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
          {required && ' *'}
        </label>
      )}
      <div className="input-wrap">
        <input id={id} type={show ? 'text' : 'password'} className="input has-icon-right" aria-invalid={!!error} {...rest} />
        <button type="button" className="input-action" onClick={() => setShow((s) => !s)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {error && <span className="field-error">{error === true ? 'Periksa kembali isian ini.' : error}</span>}
    </div>
  );
}

export function SelectField({ label, required, error, options, className = '', ...rest }) {
  const id = useId();
  return (
    <div className={`field ${error ? 'is-invalid' : ''} ${className}`}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
          {required && ' *'}
        </label>
      )}
      <select id={id} className="select" {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <span className="field-error">{error === true ? 'Periksa kembali isian ini.' : error}</span>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Cari...', className = '', autoFocus }) {
  return (
    <div className={`input-wrap search ${className}`}>
      <span className="input-icon-left"><Search /></span>
      <input
        className="input has-icon-left"
        type="search"
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
      />
    </div>
  );
}

/* ---------------- Status badge ---------------- */
const STATUS = {
  DITERIMA: { label: 'Diterima', cls: 'badge-blue', icon: Info },
  DIPROSES: { label: 'Diproses', cls: 'badge-warning', icon: Clock },
  SELESAI: { label: 'Selesai', cls: 'badge-success', icon: Check },
  DIAMBIL: { label: 'Diambil', cls: 'badge-dark', icon: Info },
  LUNAS: { label: 'Lunas', cls: 'badge-success', icon: Check },
  BELUM_LUNAS: { label: 'Belum lunas', cls: 'badge-danger', icon: CircleAlert },
  AKTIF: { label: 'Aktif', cls: 'badge-success', icon: Check },
  NONAKTIF: { label: 'Nonaktif', cls: 'badge-muted', icon: Info },
};
export const STATUS_LABEL = Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, v.label]));

export function Badge({ status, children }) {
  const s = STATUS[status] || STATUS.NONAKTIF;
  const Icon = s.icon;
  return (
    <span className={`badge ${s.cls}`}>
      <Icon aria-hidden />
      {children || s.label}
    </span>
  );
}

/* ---------------- Alert ---------------- */
const ALERT_ICON = { success: Check, warning: Info, danger: CircleAlert, info: Info, pale: Info };
export function Alert({ type = 'info', children, icon, className = '' }) {
  const Icon = icon || ALERT_ICON[type];
  return (
    <div className={`alert alert-${type} ${className}`} role={type === 'danger' ? 'alert' : 'status'}>
      <Icon aria-hidden />
      <div className="alert-body">{children}</div>
    </div>
  );
}

/* ---------------- Card / KPI ---------------- */
export function Card({ title, sub, action, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {sub && <p className="card-sub">{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function KpiCard({ icon: Icon, label, value, note }) {
  return (
    <div className="kpi">
      <div className="kpi-label">
        <Icon aria-hidden />
        {label}
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-note">{note}</div>
    </div>
  );
}

/* ---------------- EmptyState / Skeleton / ErrorState ---------------- */
export function EmptyState({ title, desc, action }) {
  return (
    <div className="empty-block">
      <div className="empty" style={{ width: '100%' }}>
        <Info aria-hidden />
        <h3>{title}</h3>
        {desc && <p>{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ rows = 3 }) {
  return (
    <div aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  );
}

export function ErrorState({ message = 'Terjadi kendala. Silakan coba beberapa saat lagi.', onRetry }) {
  return (
    <div className="empty-block">
      <Alert type="danger" className="w-full">{message}</Alert>
      {onRetry && <Button onClick={onRetry}>Coba lagi</Button>}
    </div>
  );
}

/* ---------------- Pagination ---------------- */
export function Pagination({ page, total, size, onChange }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  let start = Math.max(1, page - 1);
  const end = Math.min(pages, start + 2);
  start = Math.max(1, end - 2);
  const nums = [];
  for (let i = start; i <= end; i++) nums.push(i);
  return (
    <nav className="pagination" aria-label="Halaman">
      <button className="page-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Sebelumnya">
        <ChevronLeft size={16} />
      </button>
      {nums.map((n) => (
        <button key={n} className={`page-btn ${n === page ? 'active' : ''}`} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}>
          {n}
        </button>
      ))}
      <button className="page-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Berikutnya">
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}

/* ---------------- Modal & ConfirmDialog ---------------- */
export function Modal({ open, onClose, eyebrow, title, desc, children, actions, width }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const first = ref.current?.querySelector('input, select, button:not(.modal-x)');
    first?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref} style={width ? { maxWidth: width } : undefined}>
        <div className="modal-head">
          <div>
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h2 className="modal-title">{title}</h2>
            {desc && <p className="modal-desc">{desc}</p>}
          </div>
          {onClose && (
            <button className="icon-btn modal-x" onClick={onClose} aria-label="Tutup">
              <X />
            </button>
          )}
        </div>
        {children && <div className="modal-body">{children}</div>}
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, eyebrow, title, desc, warning, confirmLabel = 'Ya, Lanjutkan', cancelLabel = 'Kembali', danger, loading, onConfirm, onCancel, error }) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onCancel}
      eyebrow={eyebrow}
      title={title}
      desc={desc}
      actions={
        <>
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {(warning || error) && (
        <>
          {warning && <Alert type="warning">{warning}</Alert>}
          {error && <Alert type="danger">{error}</Alert>}
        </>
      )}
    </Modal>
  );
}

export function Spinner() {
  return <LoaderCircle className="spin" size={18} />;
}
