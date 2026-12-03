import { useEffect, useMemo, useState } from 'react'
import { ArrowsClockwise, Download, MagnifyingGlass, Plus, Prohibit, Snowflake, UserCircle } from '@phosphor-icons/react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button, Card, Field, Input, Modal, Notice, Select, StatusPill, Table, Tabs, Toast } from '../../components/ui.jsx'
import { useStore } from '../../lib/store.jsx'
import { StampCard } from '../../components/StampCard.jsx'
import { formatClock, formatDate, maskCode, percent, randomCode } from '../../lib/format.js'

export function RewardsPage() {
  const store = useStore()
  useEffect(() => { store.loadAdminRewards(); store.loadProducts() }, [store.loadAdminRewards, store.loadProducts])
  const [tab, setTab] = useState('all')
  const [action, setAction] = useState(null)
  const [reason, setReason] = useState('')
  const [toast, setToast] = useState(null)
  const rewards = store.adminRewards || store.card.rewards || []
  const counts = {
    all: rewards.length,
    active: rewards.filter((item) => item.status === 'active').length,
    redeemed: rewards.filter((item) => item.status === 'redeemed').length,
    expired: rewards.filter((item) => item.status === 'expired').length,
    void: rewards.filter((item) => item.status === 'void').length,
  }
  const rows = tab === 'all' ? rewards : rewards.filter((item) => item.status === tab)

  const apply = async () => {
    if (!action) return
    if (action.type === 'void') await store.voidReward(action.reward.id, reason)
    if (action.type === 'reissue') await store.reissueReward(action.reward.id, reason)
    setToast({ message: action.type === 'void' ? 'اتلغت الجايزة' : 'اتعاد إصدار الجايزة', tone: action.type === 'void' ? 'danger' : 'success' })
    setAction(null)
    setReason('')
  }

  return (
    <div className="space-y-5">
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: 'الكل', count: counts.all },
          { id: 'active', label: 'سارية', count: counts.active },
          { id: 'redeemed', label: 'اتسلّمت', count: counts.redeemed },
          { id: 'expired', label: 'انتهت', count: counts.expired },
          { id: 'void', label: 'ملغية', count: counts.void },
        ]}
      />
      <Card>
        <Table
          columns={[
            { key: 'shortCode', label: 'الكود', render: (row) => <span className="code font-bold">{row.shortCode}</span> },
            { key: 'card', label: 'الكارت', render: (row) => <span className="code">{(row.cardId || '—').slice(-6)}</span> },
            { key: 'product', label: 'المنتج', render: (row) => store.products.find((product) => product.id === row.productId)?.name },
            { key: 'issuedAt', label: 'الإصدار', render: (row) => formatDate(row.issuedAt) },
            { key: 'expiresAt', label: 'الانتهاء', render: (row) => formatDate(row.expiresAt) },
            { key: 'status', label: 'الحالة', render: (row) => <StatusPill status={row.status}>{row.status === 'active' ? 'سارية' : row.status === 'redeemed' ? 'اتسلّمت' : row.status === 'expired' ? 'انتهت' : 'ملغية'}</StatusPill> },
            { key: 'by', label: 'سلّمها', render: (row) => row.redeemedBy || '—' },
            {
              key: 'actions', label: 'إجراءات', render: (row) => (
                <div className="flex gap-1">
                  {row.status === 'active' ? <Button variant="danger" size="sm" icon={Prohibit} onClick={() => { setAction({ type: 'void', reward: row }); setReason('') }}>إلغاء</Button> : null}
                  {row.status === 'expired' && !row.reissueFromId ? <Button variant="secondary" size="sm" icon={ArrowsClockwise} onClick={() => { setAction({ type: 'reissue', reward: row }); setReason('') }}>إعادة إصدار</Button> : null}
                  {row.reissueFromId ? <span className="text-xs text-brown-500">اتعاد إصدارها ← {row.shortCode}</span> : null}
                </div>
              ),
            },
          ]}
          rows={rows}
          empty="لا توجد جوايز في هذه الحالة"
        />
      </Card>
      <Modal open={Boolean(action)} onClose={() => setAction(null)} title={action?.type === 'void' ? 'إلغاء الجايزة' : 'إعادة إصدار الجايزة'}>
        <p className="text-sm leading-7 text-brown-700">الكود: <bdi className="code font-bold">{action?.reward.shortCode}</bdi> · كل الإجراءات بتتسجل في سجل العمليات.</p>
        <Field label="السبب (إجباري)" className="mt-4"><Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="اكتب السبب" /></Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setAction(null)}>إلغاء</Button>
          <Button variant={action?.type === 'void' ? 'danger' : 'primary'} disabled={!reason.trim()} onClick={apply}>تأكيد</Button>
        </div>
      </Modal>
    </div>
  )
}

export function CardsPage() {
  const store = useStore()
  useEffect(() => { store.loadProducts() }, [store.loadProducts])
  const [query, setQuery] = useState('')
  const [goodwillOpen, setGoodwillOpen] = useState(false)
  const [goodwillCount, setGoodwillCount] = useState(3)
  const [toast, setToast] = useState(null)
  const card = store.card
  const visible = !query || card.id.includes(query) || card.rewards.some((reward) => reward.shortCode.includes(query.toUpperCase()))
  const timeline = [...card.stamps].reverse().slice(0, 12)

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="code text-lg font-bold text-burgundy-500">{card.id}</p>
              <p className="text-xs text-brown-500">كارت مجهول · {card.completedCycles} دورات مكتملة</p>
            </div>
            <StatusPill status={card.status === 'active' ? 'active' : 'void'}>{card.status === 'active' ? 'نشط' : 'موقوف'}</StatusPill>
          </div>
        </Card>
        {visible ? (
          <>
            <div className="mx-auto max-w-md"><StampCard stamps={card.stamps} campaign={store.activeCampaign} /></div>
            <Card>
              <h2 className="mb-4 font-display text-xl font-bold">Timeline الأحداث</h2>
              <div className="space-y-2">
                {timeline.map((stamp) => (
                  <div key={stamp.id} className="flex items-center justify-between rounded-md bg-cream-50 px-4 py-3 text-sm">
                    <span className="flex items-center gap-2"><span className={`size-2 rounded-full ${stamp.status === 'active' ? 'bg-success' : stamp.status === 'pending' ? 'bg-warning' : 'bg-brown-500'}`} />{stamp.status === 'active' ? 'ختم مفعّل' : stamp.status === 'pending' ? 'ختم معلّق' : stamp.status === 'frozen' ? 'ختم مجمّد' : 'ختم مستهلك'}</span>
                    <span className="num text-xs text-brown-500">{formatDate(stamp.day)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </>
        ) : (
          <Notice tone="warning" icon={MagnifyingGlass}>مفيش كارت مطابق للبحث.</Notice>
        )}
      </div>

      <div className="space-y-5">
        <Card>
          <Field label="بحث بالكارت أو كود جايزة أو QR">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="C-2041 أو K7QX42" />
          </Field>
        </Card>
        <Card>
          <h2 className="mb-4 font-display text-xl font-bold">إجراءات إدارية</h2>
          <div className="space-y-2">
            <Button full variant={card.status === 'active' ? 'danger' : 'primary'} onClick={async () => { await store.suspendCard(card.id, card.status === 'active' ? 'suspended' : 'active'); setToast({ message: 'اتحدّثت حالة الكارت', tone: 'info' }) }}>
              {card.status === 'active' ? 'إيقاف الكارت' : 'تفعيل الكارت'}
            </Button>
            <Button full variant="secondary" iconLeft={Snowflake} onClick={async () => { await store.transferFrozenStamps(card.id); setToast({ message: 'اتنقلت الأختام المجمّدة', tone: 'success' }) }}>نقل الأختام المجمّدة</Button>
            <Button full variant="secondary" iconLeft={Plus} disabled={card.goodwillStampsGranted} onClick={() => setGoodwillOpen(true)}>اختام تعويض</Button>
            {card.goodwillStampsGranted ? <p className="text-xs text-brown-500">استُخدمت مرة واحدة لهذا الكارت.</p> : null}
          </div>
        </Card>
      </div>

      <Modal open={goodwillOpen} onClose={() => setGoodwillOpen(false)} title="اختام تعويض">
        <Notice tone="warning">حد أقصى 3 أختام، مرة واحدة لكل كارت، ومع سبب مسجّل في سجل العمليات.</Notice>
        <Field label="عدد الأختام" className="mt-4"><Select value={goodwillCount} onChange={(event) => setGoodwillCount(Number(event.target.value))}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></Select></Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setGoodwillOpen(false)}>إلغاء</Button>
          <Button onClick={async () => { const added = await store.grantGoodwill(card.id, goodwillCount); setToast({ message: `اتضافت ${added} أختام`, tone: 'success' }); setGoodwillOpen(false) }}>تأكيد</Button>
        </div>
      </Modal>
    </div>
  )
}

export function ReportsPage() {
  const store = useStore()
  useEffect(() => { store.loadReports(); store.loadUsers(); store.loadAudit() }, [store.loadReports, store.loadUsers, store.loadAudit])
  const [tab, setTab] = useState('actual')
  const [range, setRange] = useState('30')
  const expectedVsActual = store.expectedVsActual || []
  const dailyStamps = store.dailyStamps || []
  const topProducts = store.topProducts || []
  const cashierRows = (store.users || []).filter((user) => user.role === 'cashier').map((user) => ({
    ...user,
    redemptions: user.redemptions ?? (store.audit || []).filter((item) => item.action === 'استبدال جايزة' && item.user === user.name).length,
  }))

  const exportCsv = () => {
    const header = 'المقياس,المتوقع,الفعلي\n'
    const body = expectedVsActual.map((row) => `${row.label},${row.expected},${row.actual}`).join('\n')
    const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'yabasha-report.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'actual', label: 'المتوقع مقابل الفعلي' }, { id: 'stats', label: 'الإحصائيات' }, { id: 'cashiers', label: 'الكاشيرية' }]} />
        <div className="flex gap-2">
          <Select value={range} onChange={(event) => setRange(event.target.value)} className="w-40"><option value="7">آخر 7 أيام</option><option value="30">آخر 30 يوم</option><option value="90">آخر 90 يوم</option></Select>
          <Button variant="secondary" icon={Download} onClick={exportCsv}>تصدير CSV</Button>
        </div>
      </div>

      {tab === 'actual' ? (
        <Card>
          <Table columns={[
            { key: 'label', label: 'المقياس', render: (row) => <span className="font-semibold">{row.label}</span> },
            { key: 'expected', label: 'المتوقع' },
            { key: 'actual', label: 'الفعلي', render: (row) => <span className={`num font-bold ${row.tone}`}>{row.actual}</span> },
          ]} rows={expectedVsActual} />
          <Notice tone="warning" className="mt-4">الفعلي أعلى من المستهدف في الاستبدال. افتح المحاكي لضبط عدد الأختام.</Notice>
        </Card>
      ) : null}

      {tab === 'stats' ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <h2 className="mb-4 font-display text-xl font-bold">الأختام يوميًا</h2>
            <div className="h-64" dir="rtl"><ResponsiveContainer width="100%" height="100%"><BarChart data={dailyStamps}><CartesianGrid strokeDasharray="3 3" stroke="#E9DACA" vertical={false} /><XAxis dataKey="day" reversed tick={{ fontSize: 10, fill: '#806B62' }} tickFormatter={(value) => value.slice(5)} /><YAxis tick={{ fontSize: 10, fill: '#806B62' }} /><Tooltip contentStyle={{ borderRadius: 12, direction: 'rtl' }} /><Bar dataKey="value" name="الأختام" fill="#651E2B" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </Card>
          <Card>
            <h2 className="mb-4 font-display text-xl font-bold">أكتر المنتجات مسحًا</h2>
            <div className="h-64" dir="rtl"><ResponsiveContainer width="100%" height="100%"><BarChart layout="vertical" data={topProducts}><CartesianGrid strokeDasharray="3 3" stroke="#E9DACA" horizontal={false} /><XAxis type="number" tick={{ fontSize: 10, fill: '#806B62' }} /><YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11, fill: '#806B62' }} /><Tooltip contentStyle={{ borderRadius: 12, direction: 'rtl' }} /><Bar dataKey="actual" name="الحصة الفعلية %" fill="#D6AA59" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>
          </Card>
          <Card className="xl:col-span-2">
            <h2 className="mb-4 font-display text-xl font-bold">توزيع الأختام على ساعات اليوم (5ص → 5ص)</h2>
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
              {Array.from({ length: 24 }, (_, index) => <div key={index} className="flex flex-col items-center gap-1"><span className="num text-[10px] text-brown-500">{(index + 5) % 24}</span><div className="h-16 w-full rounded-sm bg-gradient-to-t from-burgundy-500 to-gold-400" style={{ opacity: 0.25 + ((index * 7) % 10) / 12 }} /></div>)}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'cashiers' ? (
        <Card>
          <Table columns={[
            { key: 'name', label: 'الكاشير', render: (row) => <span className="flex items-center gap-2 font-semibold"><UserCircle size={18} />{row.name}</span> },
            { key: 'username', label: 'اسم المستخدم', render: (row) => <span className="code" dir="ltr">{row.username}</span> },
            { key: 'today', label: 'اليوم', render: (row) => <span className="num">{row.redemptions}</span> },
            { key: 'month', label: 'الشهر', render: (row) => <span className="num">{row.redemptions * 7}</span> },
            { key: 'status', label: 'الحالة', render: (row) => <StatusPill status={row.active ? 'used' : 'void'}>{row.active ? 'نشط' : 'موقوف'}</StatusPill> },
          ]} rows={cashierRows} />
        </Card>
      ) : null}
    </div>
  )
}

export function CashiersPage() {
  const store = useStore()
  useEffect(() => { store.loadUsers() }, [store.loadUsers])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', username: '', password: randomCode(8) })

  const add = (event) => {
    event.preventDefault()
    if (!form.name || !form.username || !form.password) return
    store.addCashier(form)
    setForm({ name: '', username: '', password: randomCode(8) })
    setOpen(false)
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-xl font-bold">الفريق</h2><Button iconLeft={Plus} onClick={() => setOpen(true)}>إضافة كاشير</Button></div>
        <Table columns={[
          { key: 'name', label: 'الاسم', render: (row) => <span className="font-semibold">{row.name}</span> },
          { key: 'username', label: 'اسم المستخدم', render: (row) => <span className="code" dir="ltr">{row.username}</span> },
          { key: 'role', label: 'الدور', render: (row) => row.role === 'owner' ? 'أونر' : 'كاشير' },
          { key: 'active', label: 'الحالة', render: (row) => <StatusPill status={row.active ? 'used' : 'void'}>{row.active ? 'نشط' : 'موقوف'}</StatusPill> },
          { key: 'lastLogin', label: 'آخر دخول', render: (row) => row.lastLogin ? formatDate(row.lastLogin, true) : '—' },
          { key: 'actions', label: 'إجراءات', render: (row) => row.role !== 'owner' ? <Button variant="ghost" size="sm" onClick={() => store.toggleUser(row.id)}>{row.active ? 'تعطيل' : 'تفعيل'}</Button> : null },
        ]} rows={store.users} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="إضافة كاشير">
        <form onSubmit={add} className="space-y-4">
          <Field label="الاسم"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
          <Field label="اسم المستخدم"><Input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} dir="ltr" /></Field>
          <Field label="كلمة سر مؤقتة" hint="ولّد كلمة جديدة وشاركها مع الكاشير"><div className="flex gap-2"><Input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} dir="ltr" /><Button type="button" variant="secondary" onClick={() => setForm({ ...form, password: randomCode(8) })}> توليد</Button></div></Field>
          <Button type="submit" full>إضافة</Button>
        </form>
      </Modal>
    </div>
  )
}

export function AuditPage() {
  const store = useStore()
  useEffect(() => { store.loadAudit() }, [store.loadAudit])
  const [user, setUser] = useState('all')
  const [action, setAction] = useState('all')
  const [expanded, setExpanded] = useState(null)
  const users = [...new Set(store.audit.map((item) => item.user))]
  const actions = [...new Set(store.audit.map((item) => item.action))]
  const rows = store.audit.filter((item) => (user === 'all' || item.user === user) && (action === 'all' || item.action === action))

  return (
    <Card>
      <div className="mb-5 flex flex-wrap gap-3">
        <Select value={user} onChange={(event) => setUser(event.target.value)} className="w-48"><option value="all">كل المستخدمين</option>{users.map((item) => <option key={item}>{item}</option>)}</Select>
        <Select value={action} onChange={(event) => setAction(event.target.value)} className="w-56"><option value="all">كل الإجراءات</option>{actions.map((item) => <option key={item}>{item}</option>)}</Select>
      </div>
      <Table columns={[
        { key: 'createdAt', label: 'الوقت', render: (row) => <span className="num text-xs">{formatDate(row.createdAt, true)}</span> },
        { key: 'user', label: 'المستخدم', render: (row) => <span className="font-semibold">{row.user}</span> },
        { key: 'action', label: 'الإجراء', render: (row) => <span className="rounded-full bg-burgundy-50 px-3 py-1 text-xs font-semibold text-burgundy-500">{row.action}</span> },
        { key: 'target', label: 'الهدف', render: (row) => <span className="code" dir="ltr">{maskCode(row.target)}</span> },
        { key: 'meta', label: 'التفاصيل', render: (row) => <Button variant="ghost" size="sm" onClick={() => setExpanded(expanded === row.id ? null : row.id)}>{expanded === row.id ? 'إخفاء' : 'توسيع'}</Button> },
      ]} rows={rows.map((row) => ({ ...row, details: expanded === row.id ? row.meta : null }))} />
      {expanded ? <p className="mt-4 rounded-md bg-cream-50 p-4 text-sm">{store.audit.find((row) => row.id === expanded)?.meta}</p> : null}
    </Card>
  )
}

export function SettingsPage() {
  const store = useStore()
  useEffect(() => { store.loadSettings() }, [store.loadSettings])
  const [form, setForm] = useState(store.settings)
  const [toast, setToast] = useState(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwLoading, setPwLoading] = useState(false)

  useEffect(() => { setForm(store.settings) }, [store.settings])

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />
      <Card>
        <h2 className="mb-5 font-display text-xl font-bold">إعدادات الكافيه</h2>
        <div className="space-y-4">
          <Field label="اسم الكافيه"><Input value={form.cafeName} onChange={(event) => setForm({ ...form, cafeName: event.target.value })} /></Field>
          <Field label="أقصى أختام معلّقة لكل كارت"><Input type="number" min={1} max={30} value={form.maxPendingStamps} onChange={(event) => setForm({ ...form, maxPendingStamps: Number(event.target.value) })} dir="ltr" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="أخضر حتى %"><Input type="number" min={0} max={100} value={form.greenLimit} onChange={(event) => setForm({ ...form, greenLimit: Number(event.target.value) })} dir="ltr" /></Field>
            <Field label="أصفر حتى %"><Input type="number" min={0} max={100} value={form.yellowLimit} onChange={(event) => setForm({ ...form, yellowLimit: Number(event.target.value) })} dir="ltr" /></Field>
          </div>
          <div className="rounded-md bg-cream-50 p-4 text-sm text-brown-500">بداية يوم العمل: 12:00 ص بتوقيت القاهرة.</div>
          <Button onClick={async () => {
            await store.updateSettings(form)
            setToast({ message: 'اتحفظت الإعدادات', tone: 'success' })
          }}>حفظ الإعدادات</Button>
        </div>
      </Card>
      <div className="space-y-5">
        <Card>
          <h2 className="mb-5 font-display text-xl font-bold">حسابي</h2>
          <div className="space-y-4">
            <Field label="كلمة السر الحالية"><Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="••••••••" dir="ltr" /></Field>
            <Field label="كلمة السر الجديدة"><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" dir="ltr" /></Field>
            <Button variant="secondary" disabled={pwLoading || !currentPassword || newPassword.length < 6} onClick={async () => {
              setPwLoading(true)
              try {
                await import('../../lib/api.js').then(({ apiClient }) => apiClient.post('/auth/change-password', { currentPassword, newPassword }))
                setCurrentPassword(''); setNewPassword('')
                setToast({ message: 'تم تغيير كلمة السر', tone: 'success' })
              } catch (e) {
                setToast({ message: e.message || 'تعذر تغيير كلمة السر', tone: 'danger' })
              } finally { setPwLoading(false) }
            }}>{pwLoading ? 'جاري الحفظ...' : 'تغيير كلمة السر'}</Button>
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-xl font-bold">حالة الربط</h2>
          <p className="text-sm leading-7 text-brown-500">النظام مرتبط بقاعدة البيانات عبر API. تأكد من إعدادات البيئة وتشغيل seed قبل الاستخدام.</p>
        </Card>
      </div>
    </div>
  )
}
