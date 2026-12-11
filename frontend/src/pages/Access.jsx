import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/ui';
import logo from '../assets/logo.png';

/** S15 — Akses & Sesi. Memakai LOGO FINAL (bukan logo lama yang masih ada di beberapa frame Figma). */
function AccessCard({ eyebrow, title, lead, alert, alertType, to, cta, note }) {
  useEffect(() => { document.title = `${title} · LaundryKu`; }, [title]);
  return (
    <div className="center-screen">
      <div className="access-card">
        <img src={logo} alt="LaundryKu" />
        <div className="eyebrow mb-8">{eyebrow}</div>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        {alert && <Alert type={alertType} className="mb-16" >{alert}</Alert>}
        <Link to={to} className="btn btn-primary">{cta}</Link>
        {note && <p className="note">{note}</p>}
      </div>
    </div>
  );
}

export function SessionExpired() {
  return (
    <AccessCard
      eyebrow="Expired"
      title="Sesi berakhir"
      lead="Sesi kamu telah berakhir. Silakan login kembali."
      to="/login"
      cta="Kembali ke Login"
      note="Untuk keamanan, akses halaman internal memerlukan sesi aktif."
    />
  );
}

export function Forbidden() {
  const { user } = useAuth();
  return (
    <AccessCard
      eyebrow="Forbidden"
      title="Anda tidak memiliki akses"
      lead="Kamu tidak memiliki akses ke halaman ini."
      alert="Halaman ini hanya untuk role yang berwenang. Hubungi Admin bila perlu akses."
      alertType="danger"
      to={user ? '/dashboard' : '/login'}
      cta={user ? 'Kembali ke Dashboard' : 'Kembali ke Login'}
    />
  );
}

export function NotFound() {
  const { user } = useAuth();
  return (
    <AccessCard
      eyebrow="Not found"
      title="Halaman tidak ditemukan"
      lead="Halaman yang kamu cari tidak tersedia."
      to={user ? '/dashboard' : '/login'}
      cta={user ? 'Kembali ke Dashboard' : 'Kembali ke Login'}
    />
  );
}
