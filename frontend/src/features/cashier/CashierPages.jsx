import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Camera, Check, Eye, Keyboard, LockKey, QrCode, SignOut, UserCircle, Warning, X } from '@phosphor-icons/react'
import jsQR from 'jsqr'
import { Button, Field, IconButton, Input, Notice, StatusPill } from '../../components/ui.jsx'
import { CashierShell } from '../../components/Layouts.jsx'
import { Logo } from '../../components/Logo.jsx'
import { useStore } from '../../lib/store.jsx'
import { useAuth } from '../../lib/auth.jsx'
import { formatClock, formatDate, maskCode, remainingDays } from '../../lib/format.js'

export function StaffLoginPage() {
  const store = useStore()
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.startsWith('/cashier') ? location.state.from : '/cashier'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (auth.user?.role === 'cashier') return <Navigate to={from} replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await auth.login(username.trim(), password)
      if (user.role !== 'cashier') {
        setError('هذا الحساب ليس حساب كاشير.')
        await auth.logout()
        return
      }
      navigate(from, { replace: true })
    } catch (e) {
      setError(e.message || 'اسم المستخدم أو كلمة السر غير صحيح.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-night-950 text-night-text">
      <div className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col sm:max-w-[640px]">
        <div className="lattice relative overflow-hidden bg-[radial-gradient(80%_70%_at_50%_30%,rgba(126,46,60,.92)_0%,rgba(43,10,17,0)_78%)] px-6 pb-12 pt-8">
          <div className="pointer-events-none absolute -end-20 -top-20 size-64 rounded-full border border-gold-400/20" />
          <div className="pointer-events-none absolute -bottom-24 -start-16 size-56 rounded-full bg-gold-400/10 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid size-12 place-items-center rounded-md border border-gold-400/25 bg-night-900"><Logo className="size-9" /></div>
              <div>
                <p className="font-display text-2xl font-extrabold text-gold-hi">يا باشا</p>
                <p className="text-xs text-night-muted">شاشة الاستبدال</p>
              </div>
            </div>
            <span className="inline-flex h-9 items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/10 px-3 text-xs font-bold text-gold-hi">
              <span className="size-2 rounded-full bg-gold-400" /> وضع الكاشير
            </span>
          </div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="relative mt-10">
            <h1 className="font-display text-4xl font-extrabold leading-[1.3]">دخول الكاشير</h1>
            <p className="mt-3 text-sm leading-7 text-night-muted">حساب شخصي. كل استبدال بيتسجّل باسمك، ومش هتشوف الأرباح ولا التكاليف.</p>
          </motion.div>
          <div className="relative mt-6 flex flex-wrap gap-2 text-[11px] font-semibold text-gold-hi/80">
            <span className="rounded-full bg-night-900/70 px-3 py-1.5">✓ استبدال الجوايز</span>
            <span className="rounded-full bg-night-900/70 px-3 py-1.5">✓ مراجعة الكود</span>
            <span className="rounded-full bg-night-900/70 px-3 py-1.5">✓ سجل باسمك</span>
          </div>
        </div>

        <motion.form
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          onSubmit={submit}
          className="relative -mt-6 flex-1 rounded-t-[32px] bg-cream-50 px-6 pb-10 pt-8 text-brown-900 shadow-[0_-12px_34px_rgba(0,0,0,.35)]"
        >
          <div className="mb-6 flex items-center gap-3 rounded-md border border-gold-400/40 bg-gold-50 p-3 text-sm text-gold-700">
            <Keyboard size={22} className="shrink-0" />
            <p className="leading-6">اكتب كود الجايزة بعد الدخول أو امسح QR من مباشر الكوب.</p>
          </div>

          <Field label="اسم المستخدم">
            <div className="relative" dir="ltr">
              <UserIcon />
              <Input className="ps-11" dir="ltr" autoComplete="username" value={username} onChange={(event) => { setUsername(event.target.value); setError('') }} placeholder="ahmed.cashier" />
            </div>
          </Field>
          <Field label="كلمة السر" className="mt-4">
            <div className="relative" dir="ltr">
              <LockKey size={20} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-brown-500" />
              <Input className="ps-11 pe-12" dir="ltr" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} placeholder="••••••••" />
              <button type="button" aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'} onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 end-2 my-auto grid size-11 place-items-center rounded-sm text-brown-500 hover:bg-cream-50">
                <Eye size={18} />
              </button>
            </div>
          </Field>

          {error ? <Notice tone="danger" icon={Warning} className="mt-4">{error}</Notice> : null}
          <Button type="submit" variant="gold" full size="lg" className="mt-6" icon={ArrowLeft} disabled={loading}>{loading ? 'جاري الدخول...' : 'دخول'}</Button>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
            <Link to="/" className="text-brown-500 hover:text-burgundy-500">رجوع للرئيسية</Link>
            <Link to="/admin/login" className="text-burgundy-500 hover:underline">دخول الأدمن</Link>
          </div>
        </motion.form>
      </div>
    </div>
  )
}

function UserIcon() {
  return <UserCircle size={20} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-brown-500" />
}

function extractRewardCode(raw) {
  const text = String(raw || '').trim()
  if (!text) return ''
  try {
    const url = new URL(text)
    const parts = url.pathname.split('/').filter(Boolean)
    const r = parts.findIndex((p) => ['r', 'reward', 'redeem'].includes(p.toLowerCase()))
    if (r >= 0 && parts[r + 1]) return parts[r + 1].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
  } catch {}
  return text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
}

export function CashierPage() {
  const store = useStore()
  const navigate = useNavigate()
  useEffect(() => { store.loadAudit() }, [store.loadAudit])
  const [tab, setTab] = useState('code')
  const [digits, setDigits] = useState(['K', '7', '', '', '', ''])
  const refs = useRef([])
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const detectorRef = useRef(null)
  const canvasRef = useRef(null)
  const rafRef = useRef(0)
  const lastScanRef = useRef('')
  const mountedRef = useRef(true)
  const [scanError, setScanError] = useState('')
  const [scanActive, setScanActive] = useState(false)
  const [scanStarting, setScanStarting] = useState(false)
  const name = store.session?.name || 'أحمد'
  const todayRedemptions = useMemo(() => store.audit.filter((item) => item.action === 'استبدال جايزة' && new Date(item.createdAt).toDateString() === new Date().toDateString()).length, [store.audit])

  const preview = (code) => {
    const clean = extractRewardCode(code)
    if (clean.length >= 4) navigate(`/cashier/preview/${clean}`)
  }

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
    streamRef.current?.getTracks?.().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setScanActive(false)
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
    if (scanStarting || scanActive) return
    setScanError('')
    lastScanRef.current = ''
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('المتصفح لا يدعم الكاميرا. استخدم إدخال الكود.')
      return
    }
    setScanStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      if (!mountedRef.current || tab !== 'scan') { stream.getTracks().forEach((t) => t.stop()); return }
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      setScanActive(true)
      setScanStarting(false)

      const tick = async () => {
        if (!mountedRef.current || !streamRef.current) return
        try {
          const video = videoRef.current
          if (video && video.readyState >= 2) {
            const raw = await detectQr(video)
            const value = raw ? extractRewardCode(raw) : ''
            if (value && value !== lastScanRef.current) {
              lastScanRef.current = value
              stopCamera()
              navigate(`/cashier/preview/${value}`)
              return
            }
          }
        } catch {}
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (e) {
      setScanStarting(false)
      setScanError(e?.name === 'NotAllowedError' ? 'تم رفض صلاحية الكاميرا. اسمح بالكاميرا من إعدادات المتصفح أو استخدم إدخال الكود.' : 'تعذر فتح الكاميرا. تأكد من الصلاحيات والجهاز، ويفضل فتح الصفحة عبر HTTPS أو localhost.')
    }
  }

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false; stopCamera() }
  }, [])

  useEffect(() => {
    if (tab !== 'scan') stopCamera()
  }, [tab])

  const setDigit = (index, value) => {
    const char = value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(-1)
    const next = [...digits]
    next[index] = char
    setDigits(next)
    if (char && index < 5) refs.current[index + 1]?.focus()
    if (next.every(Boolean)) window.setTimeout(() => preview(next.join('')), 150)
  }

  return (
    <CashierShell title="استبدال جايزة">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full border-2 border-gold-400 bg-burgundy-800 font-display text-2xl font-bold text-gold-hi">{name.charAt(0)}</span>
          <div>
            <p className="font-display text-xl font-extrabold">أهلًا يا {name}</p>
            <p className="text-xs text-gold-hi/80">كاشير · استبدالات النهاردة: <bdi className="num">{todayRedemptions}</bdi></p>
          </div>
        </div>
        <IconButton label="تسجيل الخروج" onClick={() => { store.logout(); navigate('/staff/login') }} className="border-night-800 bg-night-900 text-gold-hi">
          <SignOut size={20} />
        </IconButton>
      </div>

      <div className="mt-6 flex gap-2 rounded-md bg-night-900 p-1">
        <button type="button" onClick={() => setTab('code')} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-sm text-sm font-bold ${tab === 'code' ? 'bg-gold-400 text-burgundy-950' : 'text-night-muted'}`}>
          <Keyboard size={20} /> اكتب الكود
        </button>
        <button type="button" onClick={() => setTab('scan')} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-sm text-sm font-bold ${tab === 'scan' ? 'bg-gold-400 text-burgundy-950' : 'text-night-muted'}`}>
          <QrCode size={20} /> امسح QR
        </button>
      </div>

      {tab === 'code' ? (
        <div className="mt-5 rounded-lg border border-night-800 bg-night-900 p-5">
          <p className="mb-4 text-sm font-semibold text-night-muted">كود الجايزة</p>
          <div className="flex gap-2" dir="ltr">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { refs.current[index] = element }}
                value={digit}
                onChange={(event) => setDigit(index, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Backspace' && !digit && index > 0) refs.current[index - 1]?.focus()
                }}
                maxLength={1}
                inputMode="text"
                autoCapitalize="characters"
                aria-label={`خانة ${index + 1}`}
                className="h-14 min-w-0 flex-1 rounded-md border-2 border-gold-400/40 bg-burgundy-950 text-center font-mono text-xl font-bold text-gold-hi outline-none focus:border-gold-400 focus:ring-3 focus:ring-gold-400/30 sm:h-16 sm:text-2xl"
              />
            ))}
          </div>
          <Button variant="gold" full size="lg" className="mt-5" onClick={() => preview(digits.join(''))}>معاينة الجايزة</Button>
          <p className="mt-4 text-center text-xs text-night-muted">التركيز بيتنقل تلقائيًا، والمعاينة بتظهر لما تكمل 6 حروف.</p>
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-lg border-2 border-gold-400/60 bg-burgundy-950">
          <div className="relative grid h-72 place-items-center bg-black">
            <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay />
            <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_center,transparent_28%,rgba(0,0,0,.35)_70%)]">
              <div className="relative size-48 border-2 border-dashed border-gold-400/70">
                {[
                  'start-0 top-0 border-s-4 border-t-4',
                  'end-0 top-0 border-e-4 border-t-4',
                  'start-0 bottom-0 border-s-4 border-b-4',
                  'end-0 bottom-0 border-e-4 border-b-4',
                ].map((corner) => <span key={corner} className={`absolute size-10 animate-pulse border-gold-400 ${corner}`} />)}
              </div>
            </div>
            {!scanActive ? (
              <div className="absolute inset-0 grid place-items-center bg-burgundy-950/75 p-4 text-center">
                <div>
                  <Camera size={44} className="mx-auto text-gold-hi" />
                  <p className="mt-3 text-sm font-semibold text-night-text">نحتاج إذن الكاميرا لمسح QR</p>
                  <p className="mt-1 text-xs text-night-muted">اضغط الزر بالأسفل وسيظهر طلب إذن المتصفح.</p>
                  <Button variant="gold" size="md" className="mt-4" onClick={startCamera} disabled={scanStarting}>
                    {scanStarting ? 'جاري طلب الإذن...' : scanError ? 'إعادة طلب إذن الكاميرا' : 'السماح بفتح الكاميرا'}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
          <div className="p-4">
            {scanError ? <Notice tone="danger" icon={Warning} className="border-danger/30 bg-danger/10 text-night-text">{scanError}</Notice> : <p className="text-center text-xs text-night-muted">{scanActive ? 'وجّه الكاميرا لكود QR الخاص بالجايزة وسيتم فتح المعاينة تلقائيًا.' : 'لن يتم فتح الكاميرا إلا بعد ضغطك على زر السماح.'}</p>}
          </div>
        </div>
      )}

      <Notice tone="warning" icon={Warning} className="mt-5 border-gold-400/20 bg-gold-400/10 text-gold-hi">الجايزة صالحة 7 أيام بس من إصدارها.</Notice>

      <h2 className="mt-7 font-display text-xl font-bold">آخر استبدالاتك</h2>
      <div className="mt-3 space-y-2">
        {store.audit.filter((item) => item.action === 'استبدال جايزة').slice(0, 3).map((item) => (
          <div key={item.id} className="flex items-center justify-between rounded-md border border-night-800 bg-night-900 px-4 py-3">
            <div>
              <p className="text-sm font-semibold">{item.meta.split(' · ')[0]}</p>
              <p className="text-xs text-night-muted">{formatClock(item.createdAt)}</p>
            </div>
            <span className="code text-sm text-gold-hi">{maskCode(item.target)}</span>
          </div>
        ))}
      </div>
    </CashierShell>
  )
}

export function PreviewPage() {
  const { code } = useParams()
  const store = useStore()
  const navigate = useNavigate()
  const [attempts, setAttempts] = useState(0)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    store.previewReward(code).then((data) => { if (mounted) setResult(data) }).finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [code])

  const reward = result?.reward
  const product = result?.product || store.products.find((item) => item.id === reward?.productId)

  const confirm = async () => {
    const response = await store.redeemReward(code)
    navigate('/cashier/result', { state: { result: response, product, code } })
  }

  if (loading) return <CashierShell title="معاينة الجايزة"><div className="text-center text-night-muted">جاري التحميل...</div></CashierShell>

  if (result.status === 'invalid') {
    return (
      <CashierShell title="معاينة الجايزة">
        <div className="rounded-lg border border-danger/40 bg-danger/15 p-8 text-center text-white">
          <X size={54} weight="bold" className="mx-auto text-danger" />
          <h1 className="mt-5 font-display text-3xl font-extrabold">الكود مش صحيح</h1>
          <p className="mt-3 text-sm text-night-muted">محاولات متبقية: {Math.max(0, 5 - attempts - 1)}</p>
        </div>
        <Button full variant="secondary" className="mt-5" onClick={() => { setAttempts((value) => value + 1); navigate('/cashier') }}>رجوع</Button>
      </CashierShell>
    )
  }

  if (result.status !== 'active') {
    const messages = {
      redeemed: ['الجايزة دي اتسلّمت قبل كده', `الساعة ${formatClock(reward.redeemedAt)} · ${reward.redeemedBy || 'كاشير'}`],
      expired: ['الجايزة دي انتهت', `انتهت يوم ${formatDate(reward.expiresAt)}`],
      void: ['الجايزة دي اتلغت', 'راجع الأونر لو في استفسار'],
    }
    const [title, detail] = messages[result.status] || messages.void
    return (
      <CashierShell title="معاينة الجايزة">
        <div className="rounded-lg border border-danger/40 bg-danger p-8 text-center text-white">
          <X size={58} weight="bold" className="mx-auto" />
          <h1 className="mt-5 font-display text-3xl font-extrabold">{title}</h1>
          <p className="mt-3 text-sm text-white/80">{detail}</p>
        </div>
        <Button full variant="secondary" className="mt-5" onClick={() => navigate('/cashier')}>تمام</Button>
      </CashierShell>
    )
  }

  return (
    <CashierShell title="معاينة الجايزة">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-night-muted">معاينة قراءة فقط</span>
        <StatusPill status="active">سارية</StatusPill>
      </div>
      <div className="mt-6 rounded-lg border border-gold-400/25 bg-night-900 p-6 text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-burgundy-800 text-gold-hi"><GiftGlyph /></span>
        <h1 className="mt-5 font-display text-5xl font-extrabold text-gold-hi">{product?.name || 'جايزة'}</h1>
        <p className="mt-2 text-sm text-night-muted">صادلة لحد {formatDate(reward.expiresAt)} · باقي {remainingDays(reward.expiresAt)} يوم</p>
        <p className="code mt-5 text-2xl font-bold text-cream-50">{reward.shortCode}</p>
      </div>
      <Button variant="success" full size="xl" className="mt-6" iconLeft={Check} onClick={confirm}>تأكيد التسليم</Button>
      <Button variant="ghost" full className="mt-3 text-night-muted" onClick={() => navigate('/cashier')}>إلغاء</Button>
    </CashierShell>
  )
}

export function ResultPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const result = location.state?.result
  const product = location.state?.product
  const success = result?.status === 'success'

  useEffect(() => {
    if (!success) return undefined
    navigator.vibrate?.([30, 40, 30])
    const timer = window.setTimeout(() => navigate('/cashier'), 3000)
    return () => window.clearTimeout(timer)
  }, [success, navigate])

  if (!result) {
    return (
      <CashierShell>
        <Notice tone="danger" icon={Warning}>ما اتأكدش. جرّب تاني.</Notice>
        <Button full className="mt-5" onClick={() => navigate('/cashier')}>رجوع</Button>
      </CashierShell>
    )
  }

  return (
    <div className={`mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center px-6 text-center text-white ${success ? 'bg-success' : 'bg-danger'}`}>
      <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="grid size-28 place-items-center rounded-full border-4 border-white/70">
        {success ? <Check size={64} weight="bold" /> : <X size={64} weight="bold" />}
      </motion.div>
      <h1 className="mt-8 font-display text-4xl font-extrabold">{success ? `اتسلّمت ✓ ${product?.name || ''}` : 'اتسلّمت دلوقتي من جهاز تاني'}</h1>
      {success ? <p className="mt-3 text-sm text-white/80">الساعة {formatClock(result.reward.redeemedAt)} · بالهنا والشفا</p> : null}
      {!success ? <Button variant="secondary" full className="mt-8" onClick={() => navigate('/cashier')}>تمام</Button> : (
        <div className="mt-10 h-1.5 w-56 overflow-hidden rounded-full bg-white/30">
          <motion.div initial={{ width: '100%' }} animate={{ width: '0%' }} transition={{ duration: 3 }} className="h-full bg-white" />
        </div>
      )}
    </div>
  )
}

function GiftGlyph() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </svg>
  )
}
