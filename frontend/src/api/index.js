/**
 * Titik masuk tunggal lapisan data. Halaman hanya mengimpor dari sini.
 * - VITE_API_URL kosong  -> pakai mock (localStorage)
 * - VITE_API_URL terisi  -> pakai backend Java via REST
 */
import * as mock from './mock';
import * as http from './http';

export const USE_MOCK = !import.meta.env.VITE_API_URL;
const impl = USE_MOCK ? mock : http;

export const { auth, dashboard, pelanggan, layanan, pesanan, transaksi, users, aktivitas } = impl;
export { ApiError, ERR, SERVER_MESSAGE } from './errors';
