import { Link } from 'react-router-dom';
import { FileText, Users, Clock, Check, Wallet, Calendar, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dashboard } from '../api';
import { useAsync } from '../utils/hooks';
import { PageHead, usePageTitle } from '../components/layout/AppLayout';
import { Alert, Card, EmptyState, ErrorState, KpiCard, Skeleton } from '../components/ui';
import OrderTable from '../components/OrderTable';
import { salam, tanggal } from '../utils/format';

/** S02 — Dashboard Admin & S03 — Dashboard Petugas */
export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const title = isAdmin ? 'Dashboard Admin' : 'Dashboard Petugas';
  usePageTitle(title);
  const { loading, error, data, reload } = useAsync(() => dashboard.ringkasan(), []);
  const firstName = isAdmin ? 'Admin' : user.nama.split(' ')[0];

  const kpis = data
    ? isAdmin
      ? [
          { icon: FileText, label: 'Pesanan hari ini', value: data.pesananHariIni, note: 'Semua pesanan masuk' },
          { icon: Users, label: 'Diterima', value: data.diterima, note: 'Menunggu diproses' },
          { icon: Clock, label: 'Diproses', value: data.diproses, note: 'Sedang dikerjakan' },
          { icon: Check, label: 'Selesai', value: data.selesai, note: 'Menunggu diambil' },
        ]
      : [
          { icon: FileText, label: 'Perlu diproses', value: data.diterima, note: 'Pesanan diterima' },
          { icon: Clock, label: 'Sedang dikerjakan', value: data.diproses, note: 'Pantau progres laundry' },
          { icon: Check, label: 'Siap diambil', value: data.selesai, note: 'Selesai dikerjakan' },
          { icon: Wallet, label: 'Belum lunas', value: data.belumLunas, note: 'Selesaikan pembayaran' },
        ]
    : [];
  const rows = data ? (isAdmin ? data.terbaru : data.pekerjaan) : [];
  const buat = (
    <Link to="/pesanan/baru" className="btn btn-primary">
      <Plus /> Buat Pesanan
    </Link>
  );

  return (
    <>
      <PageHead
        title={title}
        desc={isAdmin ? 'Ringkasan aktivitas laundry hari ini.' : 'Kelola pekerjaan hari ini dengan lebih teratur.'}
        action={buat}
      />
      <div className="greet-row">
        <h2>
          {salam()}, {firstName}
        </h2>
        <span className="date-chip">
          <Calendar aria-hidden /> {tanggal(new Date())}
        </span>
      </div>

      {loading && (
        <Card title={isAdmin ? 'Memuat ringkasan' : 'Memuat pekerjaan'} sub={isAdmin ? 'Menyiapkan data operasional cabang.' : 'Menyiapkan antrean pesanan hari ini.'}>
          <Skeleton rows={3} />
        </Card>
      )}

      {error && (
        <Card title={isAdmin ? 'Ringkasan belum tersedia' : 'Pekerjaan gagal dimuat'}>
          <ErrorState onRetry={reload} />
        </Card>
      )}

      {data && (
        <div className="stack">
          <div className="kpi-grid">
            {kpis.map((k) => (
              <KpiCard key={k.label} {...k} />
            ))}
          </div>
          <Card
            title={isAdmin ? 'Pesanan terbaru' : 'Pekerjaan hari ini'}
            action={<Link to="/pesanan" className="btn btn-outline">Lihat semua pesanan</Link>}
          >
            {rows.length === 0 ? (
              <EmptyState
                title={isAdmin ? 'Belum ada pesanan' : 'Belum ada pekerjaan'}
                desc={isAdmin ? 'Mulai pencatatan dengan membuat pesanan pertama.' : 'Pesanan baru akan muncul di sini.'}
                action={buat}
              />
            ) : (
              <>
                <OrderTable rows={rows} />
                <div className="table-foot">
                  <span>Menampilkan {rows.length} pesanan {isAdmin ? 'terbaru' : 'aktif'}</span>
                  <span>Data per {tanggal(new Date())}</span>
                </div>
              </>
            )}
          </Card>
          <Alert type="pale">Pengambilan pesanan hanya dapat dilakukan setelah status Selesai dan pembayaran Lunas.</Alert>
        </div>
      )}
    </>
  );
}
