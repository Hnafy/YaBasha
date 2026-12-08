import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import jsQR from 'jsqr'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowSquareOut,
  Camera,
  Check,
  Clipboard,
  Clock,
  Coffee,
  DeviceMobile,
  Gift,
  Key,
  LockKey,
  Phone,
  QrCode,
  ShieldCheck,
  SignIn,
  Warning,
  WifiSlash,
  X,
} from '@phosphor-icons/react'
import { QRCodeSVG } from 'qrcode.react'
import { Button, BottomSheet, Card, EmptyState, Field, Input, Notice, ProgressBar, StatusPill, Toast } from '../../../components/ui.jsx'
import { CustomerShell } from '../../../components/Layouts.jsx'
import { Logo } from '../../../components/Logo.jsx'
import { StampCard, FezIcon } from '../../../components/StampCard.jsx'
import { RewardTicket } from '../../../components/RewardTicket.jsx'
import { useStore } from '../../../lib/store.jsx'
import { formatClock, formatDate, formatRecoveryCode, maskCode, relativeDay } from '../../../lib/format.js'
export function CardPage() {
  const store = useStore()
  const navigate = useNavigate()
  const [toast, setToast] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const activeRewards = store.card.rewards.filter((reward) => reward.status === 'active')
  const pendingStamps = store.card.stamps.filter((stamp) => stamp.status === 'pending')
  const frozenStamps = store.card.stamps.filter((stamp) => stamp.status === 'frozen')
  const history = [...store.card.stamps].reverse().slice(0, 8)
  const productName = useMemo(
    () =>
      store.activeCampaign?.rewardName ||
      store.products.find((product) => product.id === store.activeCampaign?.rewardProductId)?.name,
    [store.products, store.activeCampaign],
  )

  return (
    <CustomerShell
      action={
        <Link to="/card/save" className="inline-flex h-10 items-center gap-2 rounded-full border border-cream-border-300 bg-paper px-4 text-sm font-semibold text-brown-900">
          <LockKey size={16} /> {store.card.savedMethod ? 'كارتك محفوظ ✓' : 'احفظ كارتي'}
        </Link>
      }
    >
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
      <h1 className="font-display text-3xl font-extrabold text-brown-900">أهلاً يا باشا</h1>
      <p className="mb-5 mt-1 text-sm text-brown-500">كل كوباية بتقرّبك من جايزتك</p>

      {store.card.status !== 'active' ? <Notice tone="danger" icon={Warning} className="mb-4">الكارت ده موقوف. كلّم حد في الكافيه.</Notice> : null}
      {store.card.newDeviceBanner ? (
        <Notice tone="warning" icon={Warning} className="mb-4">
          اتربط جهاز جديد بكارتك. مش إنت؟{' '}
          <Link to="/card/devices" className="font-bold underline">افصله</Link>
        </Notice>
      ) : null}
      {!store.card.savedMethod ? (
        <button type="button" onClick={() => setToast({ message: 'احفظ كارتك عشان ما يضيعش', tone: 'info' })} className="mb-4 w-full rounded-lg border border-gold-400 bg-gold-50 px-4 py-3 text-start text-sm font-semibold text-gold-700">
          بعد تالت ختم: احفظ كارتك عشان ما يضيعش ←
        </button>
      ) : null}
      {frozenStamps.length > 0 ? <Notice tone="info" className="mb-4">عندك {frozenStamps.length} أختام من حملة قديمة محفوظة.</Notice> : null}

      <StampCard stamps={store.card.stamps} campaign={store.activeCampaign} rewardName={productName} />

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-brown-900">جوايزي النشطة</h2>
          <span className="num rounded-full bg-gold-50 px-3 py-1 text-xs font-bold text-gold-700">{activeRewards.length}</span>
        </div>
        {activeRewards.length ? (
          <div className="scrollbar-none -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
            {activeRewards.map((reward) => (
              <div key={reward.id} className="w-[280px] shrink-0">
                <RewardTicket reward={reward} product={store.products.find((product) => product.id === reward.productId)} compact onOpen={() => navigate(`/reward/${reward.id}`)} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Gift} title="لسه مفيش جوايز" description="كمّل الأختام وهتظهر لك هديتك هنا." />
        )}
      </section>

      {pendingStamps.length ? (
        <Card className="mt-5">
          <h2 className="mb-3 font-display text-lg font-bold text-brown-900">الأختام المستنية</h2>
          <div className="flex flex-wrap gap-2">
            {pendingStamps.map((stamp) => (
              <span key={stamp.id} className="inline-flex items-center gap-2 rounded-full bg-warning-bg px-3 py-2 text-xs font-semibold text-warning">
                <Clock size={15} /> يتفعّل بكرة
              </span>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="mt-5">
        <button type="button" onClick={() => setHistoryOpen((value) => !value)} className="flex w-full items-center justify-between rounded-md border border-cream-border-200 bg-paper px-4 py-3 text-sm font-bold text-brown-900">
          السجل
          <span>{historyOpen ? '−' : '+'}</span>
        </button>
        {historyOpen ? (
          <div className="mt-2 space-y-2">
            {history.map((stamp) => (
              <div key={stamp.id} className="flex items-center justify-between rounded-md bg-paper px-4 py-3 text-sm">
                <span className="text-brown-700">{stamp.code === 'GOODWILL' ? 'ختم تعويض' : 'ختم اتضاف'}</span>
                <span className="num text-xs text-brown-500">{formatDate(stamp.scanAt, true)}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-cream-border-200 pt-4 text-xs text-brown-500">
        <Link to="/card/devices" className="font-semibold text-burgundy-500 hover:underline">الأجهزة المربوطة</Link>
        <Link to="/recover" className="font-semibold text-burgundy-500 hover:underline">استرجاع كارت</Link>
      </div>
      <p className="mt-3 text-center text-[11px] text-brown-500">لو مسحت بيانات المتصفح من غير ما تحفظ كارتك هيضيع.</p>
    </CustomerShell>
  )
}
