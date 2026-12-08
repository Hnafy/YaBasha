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
function extractScanCode(raw) {
  const text = String(raw || '').trim()
  if (!text) return ''
  try {
    const url = new URL(text)
    const parts = url.pathname.split('/').filter(Boolean)
    const s = parts.findIndex((p) => ['s', 'scan'].includes(p.toLowerCase()))
    if (s >= 0 && parts[s + 1]) return parts[s + 1].trim()
  } catch {}
  return text
}

function DemoScan() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [cameraOpen, setCameraOpen] = useState(false)
  const [scanError, setScanError] = useState('')
  const [scanStarting, setScanStarting] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const detectorRef = useRef(null)
  const canvasRef = useRef(null)
  const rafRef = useRef(0)
  const lastRef = useRef('')

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
    streamRef.current?.getTracks?.().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setScanStarting(false)
  }

  const detectQr = async (video) => {
    if ('BarcodeDetector' in window) {
      detectorRef.current = detectorRef.current || new window.BarcodeDetector({ formats: ['qr_code'] })
      const codes = await detectorRef.current.detect(video).catch(() => [])
      return codes?.[0]?.rawValue || ''
    }
    const w = video.videoWidth || 0
    const h = video.videoHeight || 0
    if (!w || !h) return ''
    const canvas = canvasRef.current || document.createElement('canvas')
    canvasRef.current = canvas
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return ''
    ctx.drawImage(video, 0, 0, w, h)
    const image = ctx.getImageData(0, 0, w, h)
    const result = jsQR(image.data, w, h, { inversionAttempts: 'dontInvert' })
    return result?.data || ''
  }

  const startCamera = async () => {
    setScanError('')
    lastRef.current = ''
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('المتصفح لا يدعم الكاميرا. أدخل الكود يدويًا.')
      return
    }
    setScanStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      setScanStarting(false)
      const tick = async () => {
        if (!streamRef.current) return
        try {
          const video = videoRef.current
          if (video && video.readyState >= 2) {
            const raw = await detectQr(video)
            const value = raw ? extractScanCode(raw) : ''
            if (value && value !== lastRef.current) {
              lastRef.current = value
              stopCamera()
              setCameraOpen(false)
              navigate(`/s/${value}`)
              return
            }
          }
        } catch {}
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (e) {
      setScanStarting(false)
      setScanError(e?.name === 'NotAllowedError' ? 'تم رفض صلاحية الكاميرا. اسمح بالكاميرا من إعدادات المتصفح أو أدخل الكود يدويًا.' : 'تعذر فتح الكاميرا. تأكد من الصلاحيات والجهاز، ويفضل فتح الصفحة عبر HTTPS أو localhost.')
    }
  }

  useEffect(() => () => stopCamera(), [])
  useEffect(() => {
    const open = () => { setScanError(''); setCameraOpen(true) }
    window.addEventListener('yabasha:open-scan-camera', open)
    return () => window.removeEventListener('yabasha:open-scan-camera', open)
  }, [])
  useEffect(() => { if (cameraOpen) startCamera(); else stopCamera() }, [cameraOpen])

  const submitCode = (value) => {
    const clean = extractScanCode(value)
    if (clean) navigate(`/s/${clean}`)
  }

  return (
    <div id="demo-scan" className="card-surface rounded-[24px] p-5 shadow-md sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-xl font-bold text-brown-900">جرّب مسح QR</p>
        <span className="grid size-9 place-items-center rounded-lg bg-burgundy-50 text-burgundy-500">
          <QrCode size={20} weight="fill" />
        </span>
      </div>
      <p className="mt-2 text-sm leading-7 text-brown-500">أدخل كود QR الحقيقي من دفعة مطبوعة أو مولّدة من النظام، أو امسحه بالكاميرا.</p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          submitCode(code)
        }}
      >
        <Input id="demo-scan-input" value={code} onChange={(event) => setCode(event.target.value)} dir="ltr" aria-label="كود QR" placeholder="YB..." />
        <Button type="submit">امسح</Button>
      </form>
      <Button type="button" variant="gold" full className="mt-3" iconLeft={Camera} onClick={() => { setScanError(''); setCameraOpen(true) }}>
        مسح QR بالكاميرا
      </Button>

      {cameraOpen ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-burgundy-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-lg border border-cream-border-300 bg-paper shadow-2xl">
            <div className="flex items-center justify-between border-b border-cream-border-200 px-4 py-3">
              <p className="font-display text-lg font-bold text-brown-900">مسح QR بالكاميرا</p>
              <button type="button" aria-label="إغلاق" className="grid size-10 place-items-center rounded-sm text-brown-500 hover:bg-cream-50" onClick={() => setCameraOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="relative grid h-72 place-items-center bg-black">
              <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay />
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_center,transparent_28%,rgba(0,0,0,.35)_70%)]">
                <div className="relative size-48 border-2 border-dashed border-gold-400/70">
                  {['start-0 top-0 border-s-4 border-t-4','end-0 top-0 border-e-4 border-t-4','start-0 bottom-0 border-s-4 border-b-4','end-0 bottom-0 border-e-4 border-b-4'].map((corner) => <span key={corner} className={`absolute size-10 animate-pulse border-gold-400 ${corner}`} />)}
                </div>
              </div>
              {scanStarting ? <div className="absolute inset-0 grid place-items-center bg-burgundy-950/60 text-gold-hi text-sm font-semibold">جاري طلب إذن الكاميرا...</div> : null}
            </div>
            <div className="p-4">
              {scanError ? <Notice tone="danger" icon={Warning}>{scanError}</Notice> : <p className="text-center text-sm text-brown-500">عند السماح، وجّه الكاميرا لكود QR وسيتم فتحه تلقائيًا.</p>}
              {scanError ? <Button variant="secondary" full className="mt-3" onClick={startCamera}>إعادة طلب إذن الكاميرا</Button> : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

const scanInflight = new Map()

export function ScanPage() {
  const { code } = useParams()
  const store = useStore()
  const storeRef = useRef(store)
  storeRef.current = store
  const [result, setResult] = useState(null)
  const [phase, setPhase] = useState('loading') // loading | stamping | done

  useEffect(() => {
    let cancelled = false
    let phaseTimer = 0
    const failSafe = window.setTimeout(() => {
      if (cancelled) return
      setResult((r) => r || { status: 'invalid', message: 'timeout' })
      setPhase('done')
    }, 12000)

    const run = async () => {
      try {
        const key = String(code || '').trim()
        let req = scanInflight.get(key)
        if (!req) {
          req = Promise.resolve().then(() => storeRef.current.scan(key))
          scanInflight.set(key, req)
          req.finally(() => { if (scanInflight.get(key) === req) scanInflight.delete(key) }).catch(() => {})
        }
        const data = await req
        if (cancelled) return
        const res = data || { status: 'invalid' }
        setResult(res)
        if (res.status === 'success') {
          setPhase('stamping')
          phaseTimer = window.setTimeout(() => { if (!cancelled) setPhase('done') }, 1200)
        } else {
          setPhase('done')
        }
      } catch {
        if (cancelled) return
        setResult({ status: 'invalid' })
        setPhase('done')
      } finally {
        window.clearTimeout(failSafe)
      }
    }

    const timer = window.setTimeout(run, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.clearTimeout(failSafe)
      window.clearTimeout(phaseTimer)
    }
  }, [code])

  if (!result || phase === 'loading') {
    return (
      <div className="lattice flex min-h-dvh items-center justify-center bg-burgundy-950 px-6 text-center text-cream-50">
        <div>
          <div className="relative mx-auto grid size-44 place-items-center">
            <span className="absolute inset-0 animate-[spinSlow_2.4s_linear_infinite] rounded-full border-4 border-gold-400/20 border-t-gold-400" />
            <Logo className="size-28" />
          </div>
          <h1 className="mt-10 font-display text-4xl font-extrabold">بنضيف الختم...</h1>
          <p className="mt-3 text-base text-gold-hi">لحظة يا باشا، بنتأكد من الكود</p>
          <p className="mt-16 text-sm text-cream-50/70">مفيش تطبيق ولا تسجيل. كارتك محفوظ على موبايلك.</p>
        </div>
      </div>
    )
  }

  if (result.status !== 'success') {
    const messages = {
      used: ['الكود ده اتستخدم قبل كده', 'كل كود بينفع مرة واحدة بس. جرب كود من كوباية جديدة.'],
      invalid: ['الكود ده مش عندنا', 'اتأكد إنك بتمسح الكود اللي على كوب يا باشا.'],
      expired: ['الكود ده خلصت صلاحيته', 'الدفعة دي موقوفة أو انتهت. جرب كود أحدث.'],
      limit: ['عندك أختام مستنية يا باشا', 'استنى لما يتفعّلوا وبعدين امسح تاني.'],
      suspended: ['الكارت ده موقوف', 'كلّم حد في الكافيه عشان يراجع حالة الكارت.'],
      'no-campaign': ['مفيش عروض دلوقتي', 'تابعنا، حاجة حلوة جاية.'],
    }
    const [title, description] = messages[result.status] || messages.invalid
    return (
      <CustomerShell showNav={false}>
        <div className="rounded-lg border border-danger/20 bg-danger-bg p-8 text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-danger/10 text-danger"><Warning size={34} weight="fill" /></div>
          <h1 className="mt-5 font-display text-3xl font-extrabold text-danger">{title}</h1>
          <p className="mt-3 text-sm leading-7 text-brown-700">{description}</p>
        </div>
        <p className="my-5 text-center text-sm font-semibold text-brown-500"> كارتك لسه موجود 👇</p>
        <StampCard
          stamps={store.card.stamps}
          campaign={store.activeCampaign}
          rewardName={store.activeCampaign?.rewardName}
          compact
        />
        <Button as={Link} to="/card" full className="mt-5">شوف كارتي</Button>
      </CustomerShell>
    )
  }

  const activeCount = store.card.stamps.filter((stamp) => stamp.status === 'active').length
  const requiredStamps = store.activeCampaign?.requiredStamps || 10
  const title = result.completed ? 'مبروك يا باشا!' : result.stampStatus === 'pending' ? 'اتسجل! هيتفعّل بكرة' : 'ختمك وصل يا باشا! ☕'
  const subtitle = result.completed
    ? 'جايزتك جاهزة'
    : result.stampStatus === 'pending'
      ? `ختم واحد بس في اليوم، فالكود ده اتحجز كختم رقم ${result.stampNumber || activeCount + 1} وهيتفعّل بكرة`
      : `ضفنا لك الختم رقم ${result.stampNumber || activeCount}`
  const stamping = phase === 'stamping'

  return (
    <CustomerShell showNav={false}>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(90%_50%_at_50%_34%,#FFE9C2_0%,#FFF6E9_70%)] px-5 py-10 text-center">
        <div className="relative mx-auto grid size-40 place-items-center">
          <motion.span initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: [1, 1.08, 1], opacity: 1 }} transition={{ duration: 0.8 }} className="absolute inset-0 rounded-full border-2 border-gold-400" />
          <motion.div
            initial={{ scale: 2.2, rotate: -18, opacity: 0, y: -60 }}
            animate={{ scale: 1, rotate: 0, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24, mass: 0.8 }}
            className="stamp-seal grid size-32 place-items-center rounded-full text-burgundy-950 shadow-stamp"
          >
            <FezIcon size={64} />
          </motion.div>
          {stamping ? <motion.span initial={{ scale: 0.4, opacity: 0.7 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 0.9 }} className="absolute size-32 rounded-full border-4 border-gold-500" /> : null}
        </div>
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-8 font-display text-4xl font-extrabold text-burgundy-500">{title}</motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-3 text-lg font-semibold text-gold-700">{subtitle}</motion.p>
        <p className="mt-2 text-sm text-brown-500">{Math.max(0, requiredStamps - activeCount)} اختم فاضلين على الجايزة</p>
        <div className="mt-6 flex justify-center gap-2" dir="ltr">
          {Array.from({ length: requiredStamps }, (_, index) => (
            <span key={index} className={`size-3 rounded-full transition-all duration-500 ${index < activeCount ? 'bg-gold-400 shadow-sm' : 'bg-cream-border-300'}`} />
          ))}
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={stamping ? { x: [0, -8, 8, -5, 5, 0], opacity: 1, y: 0 } : { x: 0, opacity: 1, y: 0 }}
        transition={stamping ? { duration: 0.45, delay: 0.15 } : { duration: 0.35, delay: 0.1 }}
        className="mt-4"
      >
        <StampCard
          stamps={store.card.stamps}
          campaign={store.activeCampaign}
          rewardName={store.activeCampaign?.rewardName}
          compact
        />
      </motion.div>
      <Button as={Link} to="/card" full className="mt-5">شوف كارتي</Button>
      {!store.card.savedMethod ? (
        <Button as={Link} to="/card/save" full variant="secondary" className="mt-3">احفظ كارتك</Button>
      ) : null}
    </CustomerShell>
  )
}
