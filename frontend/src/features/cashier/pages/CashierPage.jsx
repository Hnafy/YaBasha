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
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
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
          <OtpInput
            length={6}
            value={digits}
            onChange={setDigits}
            onComplete={(code) => window.setTimeout(() => preview(code), 150)}
            normalize={extractRewardCode}
            ariaLabel="خانة"
            className="flex"
            inputClassName="h-14 min-w-0 flex-1 rounded-md border-2 border-gold-400/40 bg-burgundy-950 text-center font-mono text-xl font-bold text-gold-hi outline-none focus:border-gold-400 focus:ring-3 focus:ring-gold-400/30 sm:h-16 sm:text-2xl"
          />
          <Button variant="gold" full size="lg" className="mt-5" onClick={() => preview(digits.join(''))}>معاينة الجايزة</Button>
          <p className="mt-4 text-center text-xs text-night-muted">التركيز بيتنقل تلقائيًا، وتقدر تلصق الكود كامل مرة واحدة، والمعاينة بتظهر لما تكمل 6 حروف.</p>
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
}\n