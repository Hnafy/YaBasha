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
export function DevicesPage() {
  const store = useStore()
  const [transferOpen, setTransferOpen] = useState(false)
  const [seconds, setSeconds] = useState(300)
  const [toast, setToast] = useState(null)
  const [newCode, setNewCode] = useState(null)
  const [transfer, setTransfer] = useState(null)
  const [transferLoading, setTransferLoading] = useState(false)

  const openTransfer = async () => {
    setTransferOpen(true)
    setTransferLoading(true)
    try {
      const data = await store.createTransfer()
      setTransfer(data)
      const left = Math.max(0, Math.floor((new Date(data.expiresAt).getTime() - Date.now()) / 1000))
      setSeconds(left || 300)
    } catch (e) {
      setToast({ message: e.message || 'تعذر إنشاء رمز النقل', tone: 'danger' })
      setTransferOpen(false)
    } finally {
      setTransferLoading(false)
    }
  }

  useEffect(() => {
    if (!transferOpen || !transfer?.expiresAt) return undefined
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.floor((new Date(transfer.expiresAt).getTime() - Date.now()) / 1000))
      setSeconds(left)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [transferOpen, transfer?.expiresAt])

  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  const rest = String(seconds % 60).padStart(2, '0')

  return (
    <CustomerShell showNav={false} title="الأجهزة المربوطة">
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
      <div className="space-y-3">
        {store.card.devices.map((device) => (
          <div key={device.id} className="card-surface flex items-center gap-3 p-4">
            <span className="grid size-11 place-items-center rounded-full bg-burgundy-50 text-burgundy-500"><Phone size={22} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-brown-900">{device.label}</p>
              <p className="text-xs text-brown-500">آخر استخدام: {relativeDay(new Date(device.lastSeenAt).toISOString().slice(0, 10))}</p>
            </div>
            {device.current ? <StatusPill status="active">الجهاز ده</StatusPill> : (
              <Button size="sm" variant="danger" onClick={async () => {
                await store.revokeDevice(device.id)
                setToast({ message: 'اتفصل الجهاز', tone: 'success' })
              }}>فصل</Button>
            )}
          </div>
        ))}
      </div>

      <Card className="mt-5">
        <h2 className="mb-3 font-display text-lg font-bold text-brown-900">طرق الحفظ</h2>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between"><span>حفظ الكارت</span><StatusPill status={store.card.hasRecoveryCode ? 'active' : 'unused'}>{store.card.hasRecoveryCode ? 'فيه كود استرجاع' : 'مش محفوظ'}</StatusPill></div>
          <div className="flex items-center justify-between gap-3">
            <span>كود الاسترجاع</span>
            <Button size="sm" variant="secondary" onClick={async () => {
              const code = await store.generateRecoveryCode()
              setNewCode(code)
              setToast({ message: 'الكود القديم اتلغى', tone: 'warning' })
            }}>كود جديد</Button>
          </div>
          {newCode ? <p className="code rounded-md bg-burgundy-950 p-3 text-center text-sm text-gold-hi">{formatRecoveryCode(newCode)}</p> : null}
          <Button full variant="secondary" iconLeft={QrCode} loading={transferLoading} onClick={openTransfer}>انقل لكارتك لموبايل جديد</Button>
        </div>
      </Card>

      <BottomSheet open={transferOpen} onClose={() => { setTransferOpen(false); setTransfer(null) }} title="انقل كارتك لموبايل جديد">
        <div className="text-center">
          <div className="mx-auto grid size-44 place-items-center rounded-lg bg-paper shadow-md">
            {transfer?.code ? <QRCodeSVG value={`${window.location.origin}/transfer/${transfer.code}`} size={156} level="M" /> : <p className="text-sm text-brown-500">جاري إنشاء الرمز...</p>}
          </div>
          <p className="num mt-4 font-display text-3xl font-extrabold text-burgundy-500">{minutes}:{rest}</p>
          <p className="mt-2 text-sm text-brown-500">امسح ده من الموبايل الجديد. QR مؤقت واستخدام واحد.</p>
          {seconds === 0 ? <Button className="mt-4" onClick={openTransfer}>QR جديد</Button> : null}
        </div>
      </BottomSheet>

      <Button as={Link} to="/card" variant="ghost" full className="mt-6">رجوع لكارتي</Button>
    </CustomerShell>
  )
}
