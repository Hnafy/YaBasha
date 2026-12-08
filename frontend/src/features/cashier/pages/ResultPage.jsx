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
}\n