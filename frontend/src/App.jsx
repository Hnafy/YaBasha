import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth.jsx'
import { StoreProvider } from './lib/store.jsx'
import { CustomerShell, AdminShell } from './components/Layouts.jsx'
import { Button, EmptyState } from './components/ui.jsx'

function lazyNamed(loader, name) {
  return lazy(() => loader().then((module) => ({ default: module[name] })))
}

const HomePage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'HomePage')
const CardPage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'CardPage')
const SaveCardPage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'SaveCardPage')
const DevicesPage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'DevicesPage')
const TransferClaimPage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'TransferClaimPage')
const ScanPage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'ScanPage')
const RewardPage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'RewardPage')
const RecoverPage = lazyNamed(() => import('./features/customer/CustomerPages.jsx'), 'RecoverPage')

const StaffLoginPage = lazyNamed(() => import('./features/cashier/CashierPages.jsx'), 'StaffLoginPage')
const CashierPage = lazyNamed(() => import('./features/cashier/CashierPages.jsx'), 'CashierPage')
const PreviewPage = lazyNamed(() => import('./features/cashier/CashierPages.jsx'), 'PreviewPage')
const ResultPage = lazyNamed(() => import('./features/cashier/CashierPages.jsx'), 'ResultPage')

const AdminLoginPage = lazyNamed(() => import('./features/admin/AdminLoginPage.jsx'), 'AdminLoginPage')
const AdminHome = lazyNamed(() => import('./features/admin/AdminHome.jsx'), 'AdminHome')
const ProductsPage = lazyNamed(() => import('./features/admin/ProductsPage.jsx'), 'ProductsPage')
const BatchesPage = lazyNamed(() => import('./features/admin/BatchesPage.jsx'), 'BatchesPage')
const BatchDetailsPage = lazyNamed(() => import('./features/admin/BatchDetailsPage.jsx'), 'BatchDetailsPage')
const RewardsPage = lazyNamed(() => import('./features/admin/OperationsPages.jsx'), 'RewardsPage')
const CardsPage = lazyNamed(() => import('./features/admin/OperationsPages.jsx'), 'CardsPage')
const ReportsPage = lazyNamed(() => import('./features/admin/OperationsPages.jsx'), 'ReportsPage')
const CashiersPage = lazyNamed(() => import('./features/admin/OperationsPages.jsx'), 'CashiersPage')
const AuditPage = lazyNamed(() => import('./features/admin/OperationsPages.jsx'), 'AuditPage')
const SettingsPage = lazyNamed(() => import('./features/admin/OperationsPages.jsx'), 'SettingsPage')

function LoadingPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-cream-50">
      <span className="font-display text-lg font-bold text-burgundy-500">جاري التحميل...</span>
    </div>
  )
}

function RequireRole({ role, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingPage />
  if (user?.role !== role) {
    return <Navigate to={role === 'owner' ? '/admin/login' : '/staff/login'} replace state={{ from: location.pathname }} />
  }
  return children
}

function NotFoundPage() {
  return (
    <CustomerShell title="الصفحة مش موجودة" action={<Link to="/" className="text-sm font-bold text-burgundy-500">الرئيسية</Link>}>
      <EmptyState
        title="يا باشا، الطريق غلط"
        description="الصفحة اللي فتحتها مش موجودة أو اتغيرت."
        action={<Button as={Link} to="/" full>ارجع للرئيسية</Button>}
      />
    </CustomerShell>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <Suspense fallback={<LoadingPage />}>
          <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/card" element={<CardPage />} />
          <Route path="/card/save" element={<SaveCardPage />} />
          <Route path="/card/devices" element={<DevicesPage />} />
          <Route path="/transfer/:token" element={<TransferClaimPage />} />
          <Route path="/s/:code" element={<ScanPage />} />
          <Route path="/reward/:id" element={<RewardPage />} />
          <Route path="/r/:code" element={<RewardPage />} />
          <Route path="/recover" element={<RecoverPage />} />

          <Route path="/staff/login" element={<StaffLoginPage />} />
          <Route path="/cashier" element={<RequireRole role="cashier"><CashierPage /></RequireRole>} />
          <Route path="/cashier/preview/:code" element={<RequireRole role="cashier"><PreviewPage /></RequireRole>} />
          <Route path="/cashier/result" element={<RequireRole role="cashier"><ResultPage /></RequireRole>} />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<RequireRole role="owner"><AdminShell /></RequireRole>}>
            <Route index element={<AdminHome />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="batches" element={<BatchesPage />} />
            <Route path="batches/:id" element={<BatchDetailsPage />} />
            <Route path="campaigns" element={<Navigate to="/admin/batches" replace />} />
            <Route path="simulator" element={<Navigate to="/admin/batches" replace />} />
            <Route path="rewards" element={<RewardsPage />} />
            <Route path="cards" element={<CardsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="cashiers" element={<CashiersPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
          </Routes>
      </Suspense>
      </StoreProvider>
    </AuthProvider>
  )
}
