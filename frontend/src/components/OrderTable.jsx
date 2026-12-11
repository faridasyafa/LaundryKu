import { Link } from 'react-router-dom';
import { Badge } from './ui';
import { rupiah, tanggal } from '../utils/format';

export default function OrderTable({ rows }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>ID Pesanan</th>
            <th>Pelanggan</th>
            <th>Tanggal</th>
            <th>Total</th>
            <th>Status</th>
            <th>Pembayaran</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id}>
              <td className="strong">{o.id}</td>
              <td>{o.pelangganNama}</td>
              <td>{tanggal(o.tanggalMasuk)}</td>
              <td className="num">{rupiah(o.total)}</td>
              <td><Badge status={o.status} /></td>
              <td><Badge status={o.statusPembayaran} /></td>
              <td>
                <Link className="btn btn-tonal" to={`/pesanan/${o.id}`}>Detail</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
