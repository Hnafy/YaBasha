function UserIcon() {
  return <UserCircle size={20} className="absolute start-4 top-1/2 -translate-y-1/2 text-brown-500" />
}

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
}\n