import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CaretLeft, Gear, Gauge, Gift, House, List, NotePencil, QrCode, Receipt, SignOut, SquaresFour, Users, Warning, X } from '@phosphor-icons/react'
import { Logo } from './Logo.jsx'
import { useStore } from '../lib/store.jsx'
import { useAuth } from '../lib/auth.jsx'
import { formatDate } from '../lib/format.js'
import { Button } from './ui.jsx'

const navItems = [
  { to: '/admin', label: 'الرئيسية', icon: House, end: true },
  { to: '/admin/products', label: 'المنتجات', icon: SquaresFour },
  { to: '/admin/batches', label: 'دفعات QR', icon: QrCode },
  { to: '/admin/rewards', label: 'الجوايز', icon: Receipt },
  { to: '/admin/cards', label: 'الكروت', icon: SquaresFour },
  { to: '/admin/reports', label: 'التقارير', icon: List },
  { to: '/admin/cashiers', label: 'الكاشيرية', icon: Users },
  { to: '/admin/audit', label: 'سجل العمليات', icon: NotePencil },
  { to: '/admin/settings', label: 'الإعدادات', icon: Gear },
]

const titles = {
  '/admin': ['الرئيسية', 'نظرة سريعة على أداء الدفعات والعمليات'],
  '/admin/products': ['المنتجات', 'الأسعار والأرباح والتكلفة المحسوبة'],
  '/admin/batches': ['إدارة دفعات QR', 'إنشاء وإدارة دفعات أكواد QR حسب المنتج'],
  '/admin/rewards': ['الجوايز', 'المُصدرة والمستبدلة والمنتهية'],
  '/admin/cards': ['الكروت', 'كروت العملاء والأحداث'],
  '/admin/reports': ['التقارير', 'المتوقع مقابل الفعلي والإحصائيات'],
  '/admin/cashiers': ['الكاشيرية', 'حسابات الفريق وصلاحيات الاستبدال'],
  '/admin/audit': ['سجل العمليات', 'كل الإجراءات موثّقة باسم المستخدم'],
  '/admin/settings': ['الإعدادات', 'إعدادات الكافيه والنظام'],
}

export function CustomerShell({ children, title, action, showNav = true, className = '' }) {
  const location = useLocation()
  const store = useStore()
  const { card } = store
  useEffect(() => { store.loadCard() }, [store.loadCard])
  const activeReward = (card.rewards || []).find((reward) => reward.status === 'active') || (card.rewards || [])[0]
  const onCard = location.pathname.startsWith('/card') || location.pathname === '/'
  const onReward = location.pathname.startsWith('/reward') || location.pathname.startsWith('/r/')

  return (
    <div className={`mx-auto min-h-dvh w-full max-w-[480px] bg-cream-50 shadow-[0_0_60px_rgba(45,28,25,.08)] sm:max-w-[640px] ${className}`}>
      <div className={`px-5 pt-6 ${showNav ? 'pb-[calc(7rem+env(safe-area-inset-bottom))]' : 'pb-8'}`}>
        <header className="mb-6 flex items-center justify-between gap-3">
          <Link to="/">
          <div className="flex items-center gap-2.5 cursor-pointer">
            <div className="grid size-11 place-items-center rounded-md bg-burgundy-950 shadow-md">
              <Logo className="size-8" />
            </div>
            <span className="font-display text-2xl font-extrabold text-burgundy-500">يا باشا</span>
          </div>
          </Link>
          {action}
        </header>
        {title ? <h1 className="mb-5 font-display text-3xl font-extrabold text-brown-900">{title}</h1> : null}
        {children}
      </div>
      {showNav ? (
        <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex h-[calc(76px+env(safe-area-inset-bottom))] w-full max-w-[480px] items-center gap-1.5 rounded-t-[26px] bg-burgundy-950 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg ring-1 ring-gold-400/25 sm:max-w-[640px]">
          <NavLink
            to="/card"
            className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-xs font-bold ${onCard ? 'bg-gradient-to-l from-gold-500 to-gold-400 text-burgundy-950' : 'text-gold-hi'}`}
          >
            <SquaresFour size={22} weight={onCard ? 'fill' : 'regular'} />
            بطاقتي
          </NavLink>
          <NavLink
            to={`/reward/${activeReward?.id || 'r1'}`}
            className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-xs font-bold ${onReward ? 'bg-gradient-to-l from-gold-500 to-gold-400 text-burgundy-950' : 'text-gold-hi'}`}
          >
            <Gift size={22} weight={onReward ? 'fill' : 'regular'} />
            جوايزي
          </NavLink>
        </nav>
      ) : null}
    </div>
  )
}

export function AdminShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const store = useStore()
  const auth = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [title, subtitle] = titles[location.pathname] || ['لوحة الأدمن', 'يا باشا']

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  const logout = async () => {
    await auth.logout()
    navigate('/admin/login', { replace: true })
  }

  const sidebar = (
    <aside className="lattice flex h-full w-64 shrink-0 flex-col gap-1 overflow-y-auto bg-burgundy-950 p-4 text-cream-50">
      <div className="mb-4 flex items-center gap-3 border-b border-gold-400/20 px-2 pb-5">
        <Logo className="size-12" />
        <div className="min-w-0">
          <p className="foil-text font-display text-2xl font-extrabold">يا باشا</p>
          <p className="text-xs text-gold-hi/80">لوحة الأدمن</p>
        </div>
      </div>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `flex h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold transition ${
              isActive ? 'bg-gold-400/15 text-gold-hi ring-1 ring-inset ring-gold-400/30' : 'text-cream-50/75 hover:bg-white/5 hover:text-cream-50'
            }`
          }
        >
          <item.icon size={20} />
          {item.label}
        </NavLink>
      ))}
      <div className="mt-auto flex items-center gap-3 rounded-md border border-gold-400/20 bg-gold-400/10 p-3">
        <span className="grid size-9 place-items-center rounded-full bg-gradient-to-l from-gold-500 to-gold-400 font-display font-bold text-burgundy-950">و</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{store.session?.name || 'الأونر'}</p>
          <p className="truncate text-[11px] text-gold-hi/75">كافيه واحد · بالجنيه</p>
        </div>
        <button type="button" aria-label="تسجيل الخروج" onClick={logout} className="grid size-8 place-items-center rounded-sm text-gold-hi/80 transition hover:bg-gold-400/15 hover:text-gold-hi">
          <SignOut size={17} />
        </button>
      </div>
    </aside>
  )

  return (
    <div className="flex min-h-dvh bg-cream-50">
      <div className="sticky top-0 hidden h-dvh lg:block">{sidebar}</div>
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex bg-[rgba(26,16,11,.55)] backdrop-blur-sm lg:hidden" onMouseDown={() => setDrawerOpen(false)}>
          <div onMouseDown={(event) => event.stopPropagation()}>{sidebar}</div>
          <button type="button" aria-label="إغلاق القائمة" className="grid size-11 place-items-center rounded-md bg-paper text-burgundy-500" onClick={() => setDrawerOpen(false)}>
            <X size={20} />
          </button>
        </div>
      ) : null}
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-start gap-3">
            <button type="button" aria-label="القائمة" onClick={() => setDrawerOpen(true)} className="mt-1 grid size-10 place-items-center rounded-md border border-cream-border-300 bg-paper text-burgundy-500 lg:hidden">
              <List size={20} />
            </button>
            <div>
              <h1 className="font-display text-3xl font-extrabold text-burgundy-500 sm:text-4xl">{title}</h1>
              <p className="mt-1 text-sm text-brown-500">{subtitle}</p>
            </div>
          </div>
          <div className="flex max-w-full flex-wrap gap-2">
            <span className="inline-flex h-10 items-center gap-2 rounded-full border border-cream-border-300 bg-paper px-4 text-sm text-brown-700">{formatDate(new Date())}</span>
            <Link to="/admin/batches" className="inline-flex h-10 max-w-full items-center gap-2 rounded-full bg-burgundy-500 px-4 text-sm font-semibold text-gold-hi">
              <span className="size-2 shrink-0 rounded-full bg-gold-400" />
              <span className="min-w-0 truncate">دفعات QR</span>
            </Link>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  )
}

export function CashierShell({ children, title, action }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-night-950 text-night-text shadow-[0_0_60px_rgba(0,0,0,.35)] sm:max-w-[640px]">
      <div className="px-5 pt-6 pb-10">
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo className="size-10" />
            <div>
              <p className="font-display text-xl font-extrabold text-gold-hi">يا باشا</p>
              {title ? <p className="text-xs text-night-muted">{title}</p> : null}
            </div>
          </div>
          {action}
        </header>
        {children}
      </div>
    </div>
  )
}

export function AdminBack({ to = '/admin', children = 'رجوع للوحة' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-burgundy-500 hover:underline">
      <CaretLeft size={18} />
      {children}
    </Link>
  )
}

export function AdminWarning({ children }) {
  return <div className="mb-4 flex items-center gap-2 rounded-md border border-warning/25 bg-warning-bg px-4 py-3 text-sm text-warning"><Warning size={18} />{children}</div>
}

export function AdminAction({ children, onClick, variant = 'primary' }) {
  return <Button variant={variant} onClick={onClick}>{children}</Button>
}
