/**
 * Penyimpanan sesi di sisi browser (sessionStorage: hilang saat tab ditutup).
 * Isi: { token, user, expiresAt }.
 */
const KEY = 'laundryku.session';
export const IDLE_MINUTES = Number(import.meta.env.VITE_SESSION_MINUTES || 30);

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}

export function setSession(s) {
  if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
  else sessionStorage.removeItem(KEY);
}

export function isExpired(s = getSession()) {
  return !s || !s.expiresAt || Date.now() > new Date(s.expiresAt).getTime();
}

/** Perpanjang sesi (idle timeout) setiap kali ada aktivitas API yang berhasil. */
export function touchSession() {
  const s = getSession();
  if (s && !isExpired(s)) {
    s.expiresAt = new Date(Date.now() + IDLE_MINUTES * 60_000).toISOString();
    setSession(s);
  }
}

/** Dipanggil lapisan API saat backend menjawab 401 / sesi kedaluwarsa. */
export function emitSessionExpired() {
  window.dispatchEvent(new CustomEvent('laundryku:session-expired'));
}
export function emitForbidden() {
  window.dispatchEvent(new CustomEvent('laundryku:forbidden'));
}
