import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../api';
import { getSession, setSession, isExpired } from '../api/session';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [session, setSess] = useState(() => {
    const s = getSession();
    return s && !isExpired(s) ? s : null;
  });

  const [expired, setExpired] = useState(false);

  const login = useCallback(async (username, password) => {
    const s = await auth.login({ username, password });
    setSession(s);
    setExpired(false);
    setSess(s);
    return s;
  }, []);

  const logout = useCallback(async () => {
    await auth.logout();
    setSession(null);
    setSess(null);
    sessionStorage.removeItem('laundryku.orderDraft');
    navigate('/login', { replace: true });
  }, [navigate]);

  // Sesi berakhir: dari API (401) atau dari timer idle.
  useEffect(() => {
    const expire = () => {
      if (!getSession() && !session) return;
      setSession(null);
      setExpired(true);
      setSess(null);
      navigate('/sesi-berakhir', { replace: true });
    };
    const forbid = () => navigate('/akses-ditolak');
    window.addEventListener('laundryku:session-expired', expire);
    window.addEventListener('laundryku:forbidden', forbid);
    const t = setInterval(() => {
      const s = getSession();
      if (session && (!s || isExpired(s))) expire();
    }, 15_000);
    return () => {
      window.removeEventListener('laundryku:session-expired', expire);
      window.removeEventListener('laundryku:forbidden', forbid);
      clearInterval(t);
    };
  }, [navigate, session]);

  const user = session?.user || null;
  return (
    <AuthCtx.Provider value={{ user, session, expired, login, logout, isAdmin: user?.role === 'ADMIN' }}>
      {children}
    </AuthCtx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthCtx);
