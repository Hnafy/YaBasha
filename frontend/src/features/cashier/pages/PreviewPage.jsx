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
}\n