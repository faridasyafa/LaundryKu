import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, PasswordField, TextField } from '../components/ui';
import { ERR } from '../api';
import { USE_MOCK } from '../api';
import { Logo } from '../components/layout/AppLayout';
import logo from '../assets/logo.png';
import hero from '../assets/login-hero.jpg';

/** S01 — Login (state: default, focus, password visible, validation, invalid, inactive, loading, server error) */
export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [fieldErr, setFieldErr] = useState({});
  const [status, setStatus] = useState(null); // {type, message}
  const [loading, setLoading] = useState(false);
  const userRef = useRef(null);

  useEffect(() => {
    document.title = 'Masuk · LaundryKu';
    userRef.current?.focus();
  }, []);

  if (user) return <Navigate to={loc.state?.from || '/dashboard'} replace />;

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setFieldErr((x) => ({ ...x, [k]: false }));
  };

  async function submit(e) {
    e?.preventDefault();
    if (loading) return;
    const errs = { username: !form.username.trim(), password: !form.password };
    setFieldErr(errs);
    if (errs.username || errs.password) {
      setStatus({ type: 'danger', message: 'Username dan password wajib diisi.' });
      return;
    }
    setStatus({ type: 'info', message: 'Permintaan sedang diproses.' });
    setLoading(true);
    try {
      await login(form.username.trim(), form.password);
      navigate(loc.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      if (err.code === ERR.INVALID_CREDENTIALS) {
        setFieldErr({ username: true, password: true });
        setStatus({ type: 'danger', message: 'Username atau password yang kamu masukkan salah. Silakan periksa kembali.' });
      } else if (err.code === ERR.ACCOUNT_INACTIVE) {
        setFieldErr({ username: true, password: true });
        setStatus({ type: 'danger', message: 'Akun tidak aktif. Hubungi administrator.' });
      } else {
        setStatus({ type: 'danger', message: 'Terjadi kendala. Silakan coba beberapa saat lagi.', retry: true });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-hero" style={{ backgroundImage: `url(${hero})` }} role="img" aria-label="LaundryKu — Laundry lebih mudah, pengelolaan lebih teratur." />
      <div className="auth-panel">
        <form className="auth-form" onSubmit={submit} noValidate>
          <Logo src={logo} className="auth-brand" />
          <h1>Masuk ke akun</h1>
          <p className="lead">Selamat datang kembali. Kelola laundry lebih mudah dalam satu tempat.</p>

          <div className="stack" style={{ gap: 18 }}>
            <TextField
              label="Username"
              placeholder="Masukkan username"
              autoComplete="username"
              value={form.username}
              onChange={set('username')}
              error={fieldErr.username}
              inputRef={userRef}
              disabled={loading}
            />
            <PasswordField
              label="Password"
              placeholder="Masukkan password"
              autoComplete="current-password"
              value={form.password}
              onChange={set('password')}
              error={fieldErr.password}
              disabled={loading}
            />
            {status && <Alert type={status.type}>{status.message}</Alert>}
            {status?.retry ? (
              <Button type="submit" block>
                Coba lagi
              </Button>
            ) : (
              <Button type="submit" block loading={loading}>
                Masuk
              </Button>
            )}
            <Alert type="pale" icon={Lock}>
              Khusus Admin dan Petugas.
              <br />
              Hubungi Admin untuk bantuan akun.
            </Alert>
            {USE_MOCK && (
              <p className="t-12 muted">
                Mode demo — Admin: <b>admin</b> / <b>admin123</b> · Petugas: <b>nadia.petugas</b> / <b>Laundryku2026</b> · Akun nonaktif: <b>ayu.petugas</b>
              </p>
            )}
          </div>
          <p className="auth-foot">© {new Date().getFullYear()} LaundryKu · Sistem pengelolaan laundry</p>
        </form>
      </div>
    </div>
  );
}
