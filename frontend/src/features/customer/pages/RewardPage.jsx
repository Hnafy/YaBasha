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
export function RewardPage() {
  const { id } = useParams()
  const store = useStore()
  const [toast, setToast] = useState(null)
  const reward = store.card.rewards.find((item) => item.id === id)
  const product = store.products.find((item) => item.id === reward?.productId)

  useEffect(() => {
    let wakeLock
    const request = async () => {
      try {
        if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen')
      } catch {
        wakeLock = null
      }
    }
    request()
    return () => wakeLock?.release?.()
  }, [])

  if (!reward) {
    return (
      <CustomerShell showNav={false}>
        <EmptyState icon={Gift} title="الجايزة دي مش موجودة" description="ممكن تكون اتلغت أو الرابط غلط." action={<Button as={Link} to="/card">شوف كارتي</Button>} />
      </CustomerShell>
    )
  }

  return (
    <CustomerShell showNav={false} title="جايزتي">
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
      <RewardTicket reward={reward} product={product} onCopy={(message) => setToast({ message, tone: 'success' })} />
      {reward.status === 'active' ? (
        <>
          <Notice tone="info" icon={Clock} className="mt-5">ورّي الكود ده للكاشير. علّي سطوع الشاشة عشان المسح يكون أسرع.</Notice>
          <p className="mt-4 text-center text-xs text-brown-500">الاستلام بيتأكّد من الكاشير بس. مفيش زر استبدال هنا، فصورة الشاشة ملهاش لازمة.</p>
        </>
      ) : null}
      {reward.status === 'redeemed' ? (
        <Notice tone="success" icon={Check} className="mt-5">اتسلّمت الساعة {formatClock(reward.redeemedAt)} · بالهنا والشفا 🤎</Notice>
      ) : null}
      {reward.status === 'expired' ? (
        <Notice tone="danger" icon={Warning} className="mt-5">الجايزة دي انتهت يوم {formatDate(reward.expiresAt)}. لو في مشكلة كلّم الكافيه.</Notice>
      ) : null}
      <Button as={Link} to="/card" variant="secondary" full className="mt-5">رجوع لكارتي</Button>
    </CustomerShell>
  )
}
