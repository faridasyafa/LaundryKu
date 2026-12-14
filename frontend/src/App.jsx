import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerForm from './pages/CustomerForm';
import Services from './pages/Services';
import { OrderStepCustomer, OrderStepItems, OrderStepReview, OrderDraftProvider } from './pages/OrderNew';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Payment from './pages/Payment';
import History from './pages/History';
import Users from './pages/Users';
import ActivityLog from './pages/ActivityLog';
import { SessionExpired, Forbidden, NotFound } from './pages/Access';

/** Halaman internal wajib login (session). */
function RequireAuth({ children }) {
  const { user, expired } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to={expired ? '/sesi-berakhir' : '/login'} replace state={{ from: loc.pathname }} />;
  return children;
}
/** Halaman khusus role tertentu (otorisasi). */
function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (user?.role !== role) return <Navigate to="/akses-ditolak" replace />;
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/sesi-berakhir" element={<SessionExpired />} />
          <Route path="/akses-ditolak" element={<Forbidden />} />
          <Route
            element={
              <RequireAuth>
                <OrderDraftProvider>
                  <AppLayout />
                </OrderDraftProvider>
              </RequireAuth>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/pesanan" element={<Orders />} />
            <Route path="/pesanan/baru" element={<OrderStepCustomer />} />
            <Route path="/pesanan/baru/layanan" element={<OrderStepItems />} />
            <Route path="/pesanan/baru/review" element={<OrderStepReview />} />
            <Route path="/pesanan/:id" element={<OrderDetail />} />
            <Route path="/pelanggan" element={<Customers />} />
            <Route path="/pelanggan/baru" element={<CustomerForm />} />
            <Route path="/pelanggan/:id/edit" element={<CustomerForm />} />
            <Route path="/layanan" element={<RequireRole role="ADMIN"><Services /></RequireRole>} />
            <Route path="/pembayaran" element={<Payment />} />
            <Route path="/riwayat" element={<History />} />
            <Route path="/users" element={<RequireRole role="ADMIN"><Users /></RequireRole>} />
            <Route path="/aktivitas" element={<RequireRole role="ADMIN"><ActivityLog /></RequireRole>} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
