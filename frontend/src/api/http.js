/**
 * Implementasi API sungguhan (REST ke backend Java / Spring Boot).
 * Aktif bila VITE_API_URL diisi, mis. VITE_API_URL=http://localhost:8081
 * Kontrak lengkap ada di API_CONTRACT.md.
 */
import { ApiError, ERR, SERVER_MESSAGE } from './errors';
import { getSession, setSession, touchSession, emitSessionExpired, emitForbidden } from './session';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function qs(params = {}) {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return p.length ? '?' + new URLSearchParams(p).toString() : '';
}

async function request(method, path, body, { auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const s = getSession();
  if (auth && s?.token) headers.Authorization = `Bearer ${s.token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(ERR.SERVER, SERVER_MESSAGE, { status: 0 });
  }
  let data = null;
  const text = await res.text();
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }

  if (res.ok) {
    if (auth) touchSession();
    return data;
  }
  if (res.status === 401 && auth) {
    setSession(null);
    emitSessionExpired();
    throw new ApiError(ERR.SESSION_EXPIRED, 'Sesi kamu telah berakhir. Silakan login kembali.', { status: 401 });
  }
  if (res.status === 403 && auth && (!data?.code || data.code === ERR.FORBIDDEN)) {
    emitForbidden();
  }
  if (res.status >= 500) throw new ApiError(ERR.SERVER, SERVER_MESSAGE, { status: res.status });
  throw new ApiError(data?.code || ERR.VALIDATION, data?.message || SERVER_MESSAGE, { status: res.status, fields: data?.fields || null });
}

const get = (p, params, o) => request('GET', p + qs(params), undefined, o);
const post = (p, b, o) => request('POST', p, b, o);
const put = (p, b) => request('PUT', p, b);
const patch = (p, b) => request('PATCH', p, b);
const del = (p) => request('DELETE', p);

export const auth = {
  login: (body) => post('/api/auth/login', body, { auth: false }),
  logout: () => post('/api/auth/logout', {}).catch(() => null),
  me: () => get('/api/auth/me'),
};
export const dashboard = { ringkasan: () => get('/api/dashboard/ringkasan') };
export const pelanggan = {
  list: (params) => get('/api/pelanggan', params),
  get: (id) => get(`/api/pelanggan/${id}`),
  cekDuplikat: (params) => get('/api/pelanggan/cek-duplikat', params),
  create: (body) => post('/api/pelanggan', body),
  update: (id, body) => put(`/api/pelanggan/${id}`, body),
  remove: (id) => del(`/api/pelanggan/${id}`),
};
export const layanan = {
  list: (params = {}) => get('/api/layanan', params),
  create: (body) => post('/api/layanan', body),
  update: (id, body) => put(`/api/layanan/${id}`, body),
};
export const pesanan = {
  list: (params) => get('/api/pesanan', params),
  belumLunas: () => get('/api/pesanan/belum-lunas'),
  get: (id) => get(`/api/pesanan/${id}`),
  create: (body) => post('/api/pesanan', body),
  updateStatus: (id, status) => patch(`/api/pesanan/${id}/status`, { status }),
  bayar: (id, body) => post(`/api/pesanan/${id}/pembayaran`, body),
};
export const transaksi = { list: (params) => get('/api/transaksi', params) };
export const aktivitas = { list: (params) => get('/api/aktivitas', params) };
export const users = {
  list: (params) => get('/api/users', params),
  create: (body) => post('/api/users', body),
  update: (id, body) => put(`/api/users/${id}`, body),
  setAktif: (id, aktif) => patch(`/api/users/${id}/status`, { aktif }),
  remove: (id) => del(`/api/users/${id}`),
};
