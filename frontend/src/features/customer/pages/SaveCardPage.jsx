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
export function SaveCardPage() {
  const store = useStore()
  const navigate = useNavigate()
  const [code, setCode] = useState(null)
  const [accepted, setAccepted] = useState(false)
  const [toast, setToast] = useState(null)

  const makeCode = async () => {
    const value = await store.generateRecoveryCode()
    setCode(value)
  }

  return (
    <CustomerShell showNav={false} title="احفظ كارتي">
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
      <BottomSheet open title="احفظ كارتك عشان ما يضيعش" onClose={() => navigate('/card')}>
        <Button variant="secondary" full iconLeft={Key} onClick={makeCode}>خد كود استرجاع</Button>
        {code ? (
          <div className="mt-4 rounded-lg bg-burgundy-950 p-5 text-center text-gold-hi">
            <p className="text-xs opacity-75">الكود بيظهر مرة واحدة</p>
            <p className="code mt-3 text-2xl font-bold">{formatRecoveryCode(code)}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button size="sm" variant="gold" icon={Clipboard} onClick={async () => {
                await navigator.clipboard?.writeText(formatRecoveryCode(code))
                setToast({ message: 'اتنسخ الكود ✓', tone: 'success' })
              }}>نسخ</Button>
              <Button size="sm" variant="secondary" icon={ArrowSquareOut} onClick={() => {
                navigate(`/r/${code}`)
              }}>مشاركة الرابط</Button>
            </div>
          </div>
        ) : null}

        <label className="mt-5 flex cursor-pointer items-start gap-2 text-sm font-semibold text-brown-700">
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-burgundy-500" />
          <span>حفظت الكود</span>
        </label>
        <Button full className="mt-4" disabled={!accepted} onClick={() => navigate('/card')}>تمام</Button>
        <p className="mt-4 text-center text-xs leading-6 text-brown-500">الكود القديم يتلغي بعد كل استخدام. لو ضيّعته اعمل واحد جديد.</p>
      </BottomSheet>
    </CustomerShell>
  )
}
