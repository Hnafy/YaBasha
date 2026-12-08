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
export function RecoverPage() {
  const { code: routeCode } = useParams()
  const store = useStore()
  const navigate = useNavigate()
  const [code, setCode] = useState(formatRecoveryCode(routeCode || ''))
  const [result, setResult] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(null)
  const [toast, setToast] = useState(null)

  const isLocked = lockedUntil ? new Date(lockedUntil).getTime() > Date.now() : attempts >= 5

  useEffect(() => {
    if (!lockedUntil) return
    const ms = new Date(lockedUntil).getTime() - Date.now()
    if (ms <= 0) { setLockedUntil(null); return }
    const t = window.setTimeout(() => setLockedUntil(null), ms)
    return () => window.clearTimeout(t)
  }, [lockedUntil])

  const submit = async (event) => {
    event.preventDefault()
    if (isLocked) return
    const response = await store.recoverCard(code)
    if (response.status === 'success') {
      setResult(response.code)
      setAttempts(0)
      setLockedUntil(null)
      setToast({ message: 'أهلًا بيك تاني يا باشا', tone: 'success' })
    } else if (response.status === 'locked') {
      setLockedUntil(response.lockedUntil || new Date(Date.now() + 15 * 60 * 1000).toISOString())
      setAttempts(5)
    } else {
      const remaining = typeof response.remainingAttempts === 'number' ? response.remainingAttempts : Math.max(0, 5 - (attempts + 1))
      setAttempts(5 - remaining)
    }
  }

  return (
    <CustomerShell showNav={false} title="استرجاع كارت">
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
      {!result ? (
        <form onSubmit={submit}>
          <Field label="كود الاسترجاع" hint="12 حرفًا، بشرطات أو بدونها">
            <Input value={code} onChange={(event) => setCode(formatRecoveryCode(event.target.value))} dir="ltr" placeholder="XXXX-XXXX-XXXX" className="code text-center" />
          </Field>
          {attempts > 0 && !isLocked ? <p className="mt-3 text-sm font-semibold text-danger">الكود ده مش صح. محاولات متبقية: {Math.max(0, 5 - attempts)}</p> : null}
          <Button type="submit" full className="mt-5" disabled={isLocked}>افتح كارتي</Button>
          {isLocked ? <p className="mt-4 text-center text-sm text-danger">استنى 15 دقيقة وحاول تاني.</p> : null}
        </form>
      ) : (
        <Notice tone="success" icon={Check}>
          كارتك رجع ✓. الكود القديم اتلغى عشان أمانك، احفظ الكود الجديد:
          <p className="code mt-3 text-lg font-bold">{formatRecoveryCode(result)}</p>
        </Notice>
      )}

      <div className="mt-6 space-y-3">
        <Link to="/card/devices" className="flex items-center gap-3 rounded-md bg-paper p-4 text-sm font-semibold text-brown-700">
          <QrCode size={20} className="text-burgundy-500" /> عندك الموبايل القديم؟ انقل بالـ QR
        </Link>
        <p className="rounded-md bg-cream-50 p-4 text-xs leading-6 text-brown-500">ما حفظتش حاجة؟ للأسف مفيش طريقة نتأكد بيها إن الكارت بتاعك من غير كود. كلّم الكافيه.</p>
      </div>
      <Button as={Link} to="/card" variant="ghost" full className="mt-4">رجوع لكارتي</Button>
    </CustomerShell>
  )
}
