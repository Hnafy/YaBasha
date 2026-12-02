import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, LockKey, ShieldCheck, UserCircle } from '@phosphor-icons/react'
import { Button, Field, Input, Notice } from '../../components/ui.jsx'
import { Logo } from '../../components/Logo.jsx'
import { useAuth } from '../../lib/auth.jsx'

export function AdminLoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.startsWith('/admin') ? location.state.from : '/admin'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (auth.user?.role === 'owner') return <Navigate to={from} replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await auth.login(username.trim(), password)
      if (user.role !== 'owner') {
        setError('هذا الحساب ليس حساب أدمن.')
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
    <div className="min-h-dvh bg-cream-50">
      <div className="mx-auto grid min-h-dvh max-w-6xl lg:grid-cols-2">
        <section className="lattice relative hidden flex-col justify-between overflow-hidden bg-burgundy-950 p-10 text-cream-50 lg:flex">
          <div className="pointer-events-none absolute -end-24 -top-24 size-96 rounded-full bg-gold-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -start-20 size-80 rounded-full bg-burgundy-500/60 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="grid size-16 place-items-center rounded-md border border-gold-400/30 bg-burgundy-900"><Logo className="size-12" /></div>
            <div>
              <p className="foil-text font-display text-4xl font-extrabold">يا باشا</p>
              <p className="text-sm text-gold-hi/75">لوحة التحكم</p>
            </div>
          </div>
          <div className="relative max-w-md">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/10 px-4 py-2 text-sm font-semibold text-gold-hi"><ShieldCheck size={18} /> مساحة الأونر</span>
            <h2 className="mt-6 font-display text-5xl font-extrabold leading-[1.3]">كل الحملة والربح<span className="text-gold-hi"> قدّامك.</span></h2>
            <p className="mt-5 leading-8 text-cream-50/75">دير محاكي الأرباح، اضبط الجوايز، وتابع كل استبدال باسم الكاشير اللي سجّله.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {['حملة واحدة فعّالة', 'أرباح بالجنيه', 'سجل عمليات كامل'].map((item) => (
                <div key={item} className="rounded-md border border-gold-400/20 bg-gold-400/5 p-4 text-sm font-semibold text-gold-hi/90">{item}</div>
              ))}
            </div>
          </div>
          <p className="relative text-xs text-cream-50/50">دخول مؤقت لحين ربط الباك إند.</p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="grid size-12 place-items-center rounded-md bg-burgundy-950"><Logo className="size-9" /></div>
              <div>
                <p className="font-display text-2xl font-extrabold text-burgundy-500">يا باشا</p>
                <p className="text-xs text-brown-500">لوحة التحكم</p>
              </div>
            </div>

            <div className="rounded-lg border border-cream-border-200 bg-paper p-6 shadow-lg sm:p-8">
              <p className="text-xs font-bold tracking-wide text-gold-700">ADMIN CONSOLE</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-brown-900">تسجيل دخول الأدمن</h1>
              <p className="mt-2 text-sm leading-7 text-brown-500">ادخل بيانات الأونر لمتابعة الحملة والعمليات.</p>

              <form onSubmit={submit} className="mt-7 space-y-5">
                <Field label="اسم المستخدم">
                  <div className="relative" dir="ltr">
                    <UserCircle size={20} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-brown-500" />
                    <Input className="ps-11" dir="ltr" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="admin" />
                  </div>
                </Field>
                <Field label="كلمة السر">
                  <div className="relative" dir="ltr">
                    <LockKey size={20} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-brown-500" />
                    <Input className="ps-11 pe-12" dir="ltr" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" />
                    <button type="button" aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'} onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 end-2 my-auto grid size-11 place-items-center rounded-sm text-brown-500 hover:bg-cream-50">
                      <Eye size={18} />
                    </button>
                  </div>
                </Field>
                {error ? <Notice tone="danger" icon={ShieldCheck}>{error}</Notice> : null}
                <Button type="submit" size="lg" full icon={ArrowLeft} disabled={loading}>{loading ? 'جاري الدخول...' : 'دخول للوحة'}</Button>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold">
                <Link to="/" className="text-brown-500 hover:text-burgundy-500">رجوع للرئيسية</Link>
                <Link to="/staff/login" className="text-burgundy-500 hover:underline">دخول الكاشير</Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

