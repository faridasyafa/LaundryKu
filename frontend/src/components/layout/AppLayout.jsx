import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { House, FileText, Users, Shirt, Wallet, History, LogOut, Menu, ChevronDown, ScrollText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import logoSidebar from '../../assets/logo-sidebar.png';

const MENU = [
  { to: '/dashboard', label: 'Dashboard', icon: House },
  { to: '/pesanan', label: 'Pesanan', icon: FileText },
  { to: '/pelanggan', label: 'Pelanggan', icon: Users },
  { to: '/layanan', label: 'Layanan & Tarif', icon: Shirt, admin: true },
  { to: '/pembayaran', label: 'Pembayaran', icon: Wallet },
  { to: '/riwayat', label: 'Riwayat', icon: History },
  { to: '/users', label: 'Manajemen User', icon: Users, admin: true },
  { to: '/aktivitas', label: 'Log Aktivitas', icon: ScrollText, admin: true },
];

export function Logo({ src = logoSidebar, className = 'sidebar-brand' }) {
  return (
    <div className={className}>
      <img src={src} alt="" />
      <span>LaundryKu</span>
    </div>
  );
}

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const [title, setTitle] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const loc = useLocation();
  const menuRef = useRef(null);

  useEffect(() => setNavOpen(false), [loc.pathname]);
  useEffect(() => {
    document.title = title ? `${title} · LaundryKu` : 'LaundryKu';
  }, [title]);
  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const toggleNav = () => {
    if (window.matchMedia('(max-width: 1024px)').matches) setNavOpen((v) => !v);
    else setCollapsed((v) => !v);
  };
  const roleLabel = isAdmin ? 'Administrator' : 'Petugas';
  const shortName = isAdmin ? 'Admin' : user.nama.split(' ')[0];

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''} ${navOpen ? 'nav-open' : ''}`}>
      <aside className="sidebar" aria-label="Navigasi utama">
        <Logo />
        <div className="sidebar-ws">WORKSPACE &nbsp;/&nbsp; {isAdmin ? 'ADMIN' : 'PETUGAS'}</div>
        <nav className="sidebar-nav">
          {MENU.filter((m) => !m.admin || isAdmin).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <p className="sidebar-tag">
            Laundry lebih mudah,
            <br />
            pengelolaan lebih teratur.
          </p>
          <button className="sidebar-logout" onClick={logout}>
            <LogOut aria-hidden />
            Keluar
          </button>
        </div>
      </aside>
      <div className="sidebar-backdrop" onClick={() => setNavOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={toggleNav} aria-label="Buka/tutup menu">
            <Menu />
          </button>
          <span className="topbar-title">{title}</span>
          <div className="topbar-user" ref={menuRef}>
            <button className="user-trigger" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen}>
              <Users aria-hidden />
              <span>{shortName}</span>
              <span className="role-label">&nbsp;/&nbsp; {roleLabel}</span>
              <ChevronDown aria-hidden />
            </button>
            {menuOpen && (
              <div className="user-menu" role="menu">
                <div className="user-menu-head">
                  <div className="strong">{user.nama}</div>
                  <div className="muted t-12">
                    @{user.username} · {roleLabel}
                  </div>
                </div>
                <button onClick={logout} role="menuitem">
                  <LogOut /> Keluar
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="page">
          <Outlet context={{ setTitle }} />
        </main>
      </div>
    </div>
  );
}

/** Dipanggil di setiap halaman untuk mengisi judul topbar. */
// eslint-disable-next-line react-refresh/only-export-components
export function usePageTitle(t) {
  const ctx = useOutletContext();
  useEffect(() => {
    ctx?.setTitle(t);
  }, [ctx, t]);
}

export function PageHead({ title, desc, action }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {action}
    </div>
  );
}
