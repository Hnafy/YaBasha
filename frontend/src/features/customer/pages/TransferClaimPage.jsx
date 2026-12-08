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
export function TransferClaimPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  const [status, setStatus] = useState('loading') // loading | success | error
  const [message, setMessage] = useState('')
  const claimedRef = useRef(false)

  useEffect(() => {
    if (claimedRef.current) return undefined
    claimedRef.current = true
    let active = true
    const run = async () => {
      const res = await store.claimTransfer(token)
      if (!active) return
      if (res.ok) {
        setStatus('success')
        window.setTimeout(() => navigate('/card', { replace: true }), 1200)
      } else {
        setStatus('error')
        setMessage(res.message || 'رمز النقل غير صحيح أو انتهت صلاحيته')
      }
    }
    run()
    return () => { active = false }
  }, [token, store, navigate])

  return (
    <CustomerShell showNav={false} title="نقل الكارت">
      <Card className="p-8 text-center">
        {status === 'loading' ? (
          <>
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-burgundy-50 text-burgundy-500"><QrCode size={30} /></span>
            <h1 className="mt-4 font-display text-2xl font-extrabold text-brown-900">بننقل كارتك...</h1>
            <p className="mt-2 text-sm text-brown-500">ثانية واحدة وهنربط الكارت بالموبايل ده.</p>
          </>
        ) : null}
        {status === 'success' ? (
          <>
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-success-50 text-success-600"><Check size={30} weight="bold" /></span>
            <h1 className="mt-4 font-display text-2xl font-extrabold text-brown-900">الكارت اتنقلت بنجاح</h1>
            <p className="mt-2 text-sm text-brown-500">هنفتحلك الكارت دلوقتي...</p>
          </>
        ) : null}
        {status === 'error' ? (
          <>
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-danger-50 text-danger-600"><Warning size={30} /></span>
            <h1 className="mt-4 font-display text-2xl font-extrabold text-brown-900">ماقدرناش ننقل الكارت</h1>
            <p className="mt-2 text-sm text-brown-500">{message}</p>
            <Button as={Link} to="/recover" className="mt-5" full>جرّب استرجاع بالكود</Button>
          </>
        ) : null}
      </Card>
    </CustomerShell>
  )
}
