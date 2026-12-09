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
import { Button, BottomSheet, Card, EmptyState, Field, Input, Notice, ProgressBar, StatusPill, Toast } from '../../components/ui.jsx'
import { CustomerShell } from '../../components/Layouts.jsx'
import { Logo } from '../../components/Logo.jsx'
import { StampCard, FezIcon } from '../../components/StampCard.jsx'
import { RewardTicket } from '../../components/RewardTicket.jsx'
import { useStore } from '../../lib/store.jsx'
import { formatClock, formatDate, formatRecoveryCode, maskCode, relativeDay } from '../../lib/format.js'

export function HomePage() {
  const reduce = useReducedMotion()
  const store = useStore()

  useEffect(() => {
    store.loadCard()
  }, [store.loadCard])

  const rewardName = useMemo(
    () =>
      store.activeCampaign?.rewardName ||
      store.products.find((product) => product.id === store.activeCampaign?.rewardProductId)?.name,
    [store.products, store.activeCampaign],
  )
  const cardLoading = Boolean(store.loadingMap?.card && !store.loadedMap?.card)
  const activeRewardsCount = store.card.rewards.filter((reward) => reward.status === 'active').length

  return (
    <div className="relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(68%_55%_at_50%_0%,rgba(214,170,89,0.18)_0%,rgba(101,30,43,0.05)_52%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="lattice pointer-events-none absolute inset-x-0 top-0 -z-10 h-[540px] opacity-45 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_75%)]"
      />

      <div className="mx-auto min-h-dvh max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="group flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-xl bg-burgundy-950 shadow-md ring-1 ring-gold-400/35 transition group-hover:ring-gold-400/70">
              <Logo className="size-9" />
            </div>
            <div>
              <span className="block font-display text-2xl font-extrabold leading-none text-burgundy-500 sm:text-3xl">يا باشا</span>
              <span className="mt-1 hidden text-[11px] font-semibold text-brown-500 sm:block">كارت الولاء الرقمي</span>
            </div>
          </Link>
          <div className="hidden items-center gap-2 sm:flex">
            <Link to="/admin/login" className="rounded-full border border-cream-border-300 bg-paper/90 px-5 py-2 text-sm font-semibold text-brown-700 shadow-sm transition hover:border-gold-400 hover:bg-gold-50 hover:text-burgundy-600">دخول الأدمن</Link>
            <Link to="/staff/login" className="rounded-full border border-cream-border-300 bg-paper/90 px-5 py-2 text-sm font-semibold text-brown-700 shadow-sm transition hover:border-gold-400 hover:bg-gold-50 hover:text-burgundy-600">دخول الفريق</Link>
          </div>
        </header>

        <section className="mt-10 grid items-center gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/45 bg-gold-50/90 px-4 py-1.5 text-sm font-semibold text-gold-700 shadow-sm">
              <span className="size-2 rounded-full bg-burgundy-500" />
              <Gift size={17} weight="fill" className="text-burgundy-500" />
              نظام ولاء بلا تسجيل
            </span>

            <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.2] text-brown-900 sm:text-6xl lg:text-[4.25rem]">
              نورتنا{' '}
              <span className="relative inline-block text-burgundy-500">
                يا باشا
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 16"
                  fill="none"
                  className="pointer-events-none absolute -bottom-2 start-0 h-3.5 w-full text-gold-400"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M4 11.5C58 3.5 148 2.5 216 10.5"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-9 text-brown-700">
              امسح الـ QR اللي على كوبك، اجمع الأختام، وخد جايزتك من الكاشير. من غير حساب ومن غير بيانات شخصية.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                as={Link}
                to="/card"
                size="xl"
                iconLeft={ArrowSquareOut}
                className="shadow-[0_12px_26px_-10px_rgba(101,30,43,0.55)]"
              >
                شوف كارتي
              </Button>
              <Button
                type="button"
                size="xl"
                variant="secondary"
                iconLeft={QrCode}
                onClick={() => window.dispatchEvent(new CustomEvent('yabasha:open-scan-camera'))}
              >
                جرّب مسح QR
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap gap-2.5 text-xs font-semibold text-brown-700">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border-200 bg-paper/90 px-3.5 py-2 shadow-sm">
                <Clock size={15} weight="fill" className="text-gold-700" />
                ختم واحد يوميًا
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border-200 bg-paper/90 px-3.5 py-2 shadow-sm">
                <Gift size={15} weight="fill" className="text-burgundy-500" />
                الجايزة صالحة 7 أيام
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border-200 bg-paper/90 px-3.5 py-2 shadow-sm">
                <DeviceMobile size={15} weight="fill" className="text-gold-700" />
                الكارت محفوظ على موبايلك
              </span>
            </div>

            <div className="mt-8 grid max-w-xl grid-cols-3 gap-2 rounded-2xl border border-cream-border-200 bg-paper/75 p-3 shadow-sm backdrop-blur-xs sm:gap-3 sm:p-4">
              {[
                { step: '1', label: 'امسح الكود', sub: 'من على الكوباية' },
                { step: '2', label: 'اجمع الأختام', sub: 'ختم كل يوم' },
                { step: '3', label: 'استلم هديتك', sub: 'مباشرة من الكاشير' },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-2 rounded-xl px-1.5 py-1 sm:gap-2.5">
                  <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-burgundy-50 text-xs font-extrabold text-burgundy-500 ring-1 ring-burgundy-500/15 sm:size-7">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xs font-bold text-brown-900 sm:text-sm">{item.label}</p>
                    <p className="mt-0.5 hidden text-[11px] text-brown-500 sm:block">{item.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-[440px] space-y-4 lg:col-span-5"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(circle_at_50%_35%,rgba(214,170,89,0.28),rgba(101,30,43,0.12)_55%,transparent_78%)] blur-xl"
            />

            {cardLoading ? (
              <div
                aria-label="جاري تحميل كارتك"
                className="primary-card relative overflow-hidden rounded-[28px] p-5 sm:p-6"
              >
                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-2">
                    <div className="h-3 w-20 animate-pulse rounded-full bg-gold-400/30" />
                    <div className="h-4 w-44 animate-pulse rounded-full bg-cream-50/20" />
                  </div>
                  <div className="h-10 w-16 animate-pulse rounded-lg bg-gold-400/25" />
                </div>
                <div className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-3">
                  {Array.from({ length: 10 }, (_, index) => (
                    <div
                      key={index}
                      className="mx-auto size-9 animate-pulse rounded-full border-2 border-gold-400/25 bg-burgundy-950/35 sm:size-11"
                    />
                  ))}
                </div>
                <div className="mt-5 h-10 animate-pulse rounded-md bg-burgundy-950/55" />
                <div className="mt-4 h-2 animate-pulse rounded-full bg-burgundy-950/60" />
              </div>
            ) : (
              <StampCard
                stamps={store.card.stamps}
                campaign={store.activeCampaign}
                rewardName={rewardName}
                compact
              />
            )}

            {activeRewardsCount > 0 ? (
              <Link
                to="/card"
                className="flex items-center justify-between gap-2 rounded-2xl border border-gold-400/60 bg-gold-50 px-4 py-2.5 text-sm font-bold text-gold-700 shadow-sm transition hover:bg-gold-100"
              >
                <span className="inline-flex items-center gap-2">
                  <Gift size={18} weight="fill" className="text-burgundy-500" />
                  عندك <bdi className="num">{activeRewardsCount}</bdi> جايزة جاهزة للاستلام!
                </span>
                <span className="text-xs text-burgundy-500">عرض ←</span>
              </Link>
            ) : null}

            <DemoScan />
          </motion.div>
        </section>
      </div>
    </div>
  )
}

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
    <div id="demo-scan" className="card-surface p-6">
      <p className="font-display text-xl font-bold text-brown-900">جرّب مسح QR</p>
      <p className="mt-2 text-sm leading-7 text-brown-500">أدخل كود QR الحقيقي من دفعة مطبوعة أو مولّدة من النظام، أو امسحه بالكاميرا.</p>
      <form
        className="mt-5 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          submitCode(code)
        }}
      >
        <Input id="demo-scan-input" value={code} onChange={(event) => setCode(event.target.value)} dir="ltr" aria-label="كود QR" placeholder="YB..." />
        <Button type="submit">امسح</Button>
      </form>
      <Button type="button" variant="secondary" full className="mt-3" iconLeft={Camera} onClick={() => { setScanError(''); setCameraOpen(true) }}>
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
  const [toast, setToast] = useState(null)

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
        <StampCard stamps={store.card.stamps} campaign={store.activeCampaign} compact />
        <Button as={Link} to="/card" full className="mt-5">شوف كارتي</Button>
      </CustomerShell>
    )
  }

  const activeCount = store.card.stamps.filter((stamp) => stamp.status === 'active').length
  const requiredStamps = store.activeCampaign?.requiredStamps || 10
  const isCompleted = Boolean(result.completed || result.reward)
  const issuedReward = result.reward
    ? (store.card.rewards.find((r) => r.id === result.reward.id) || result.reward)
    : null
  const issuedProduct =
    store.products.find((p) => p.id === issuedReward?.productId) ||
    (issuedReward?.productName ? { name: issuedReward.productName } : store.activeCampaign?.rewardName ? { name: store.activeCampaign.rewardName } : undefined)
  const filledDots = isCompleted ? requiredStamps : activeCount
  const title = isCompleted ? 'مبروك يا باشا!' : result.stampStatus === 'pending' ? 'اتسجل! هيتفعّل بكرة' : 'ختمك وصل يا باشا! ☕'
  const subtitle = isCompleted
    ? 'جايزتك جاهزة'
    : result.stampStatus === 'pending'
      ? `ختم واحد بس في اليوم، فالكود ده اتحجز كختم رقم ${result.stampNumber || activeCount + 1} وهيتفعّل بكرة`
      : `ضفنا لك الختم رقم ${result.stampNumber || activeCount}`
  const stamping = phase === 'stamping'

  return (
    <CustomerShell showNav={false}>
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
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
        <p className="mt-2 text-sm text-brown-500">
          {isCompleted
            ? 'كملت الأختام المطلوبة! ورّي الكود أو الـ QR ده للكاشير عشان تستلم جايزتك'
            : `${Math.max(0, requiredStamps - activeCount)} اختم فاضلين على الجايزة`}
        </p>
        <div className="mt-6 flex justify-center gap-2" dir="ltr">
          {Array.from({ length: requiredStamps }, (_, index) => (
            <span key={index} className={`size-3 rounded-full transition-all duration-500 ${index < filledDots ? 'bg-gold-400 shadow-sm' : 'bg-cream-border-300'}`} />
          ))}
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={stamping ? { x: [0, -8, 8, -5, 5, 0], opacity: 1, y: 0 } : { x: 0, opacity: 1, y: 0 }}
        transition={stamping ? { duration: 0.45, delay: 0.15 } : { duration: 0.35, delay: 0.1 }}
        className="mt-4"
      >
        {isCompleted && issuedReward ? (
          <RewardTicket
            reward={issuedReward}
            product={issuedProduct}
            onCopy={(message) => setToast({ message, tone: 'success' })}
          />
        ) : (
          <StampCard stamps={store.card.stamps} campaign={store.activeCampaign} compact />
        )}
      </motion.div>
      <Button as={Link} to="/card" full className="mt-5">شوف كارتي</Button>
      {!store.card.savedMethod ? (
        <Button as={Link} to="/card/save" full variant="secondary" className="mt-3">احفظ كارتك</Button>
      ) : null}
    </CustomerShell>
  )
}

export function CardPage() {
  const store = useStore()
  const navigate = useNavigate()
  const [toast, setToast] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const activeRewards = store.card.rewards.filter((reward) => reward.status === 'active')
  const pendingStamps = store.card.stamps.filter((stamp) => stamp.status === 'pending')
  const frozenStamps = store.card.stamps.filter((stamp) => stamp.status === 'frozen')
  const history = [...store.card.stamps].reverse().slice(0, 8)
  const productName = useMemo(() => store.products.find((product) => product.id === store.activeCampaign?.rewardProductId)?.name, [store.products, store.activeCampaign])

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
                <RewardTicket
                  reward={reward}
                  product={store.products.find((product) => product.id === reward.productId) || (reward.productName ? { name: reward.productName } : undefined)}
                  compact
                  onCopy={(message) => setToast({ message, tone: 'success' })}
                  onOpen={() => navigate(`/reward/${reward.id}`)}
                />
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

export function RewardPage() {
  const { id, code } = useParams()
  const store = useStore()
  const [toast, setToast] = useState(null)
  const reward = store.card.rewards.find(
    (item) => (id && item.id === id) || (code && item.shortCode?.toUpperCase() === code.toUpperCase()),
  )
  const product =
    store.products.find((item) => item.id === reward?.productId) ||
    (reward?.productName ? { name: reward.productName } : undefined)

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
