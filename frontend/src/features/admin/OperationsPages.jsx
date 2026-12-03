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
  useEffect(() => { store.loadAdminCards(); store.loadProducts(); store.loadBatches() }, [store.loadAdminCards, store.loadProducts, store.loadBatches])
  useEffect(() => {
    const refreshOnFocus = () => store.loadAdminCards(true)
    window.addEventListener('focus', refreshOnFocus)
    return () => window.removeEventListener('focus', refreshOnFocus)
  }, [store.loadAdminCards])

  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [actionModal, setActionModal] = useState(null)
  const [goodwillCount, setGoodwillCount] = useState(3)
  const [toast, setToast] = useState(null)

  const activeBatch = (store.batches || []).find((batch) => batch.status === 'active')
  const campaign = store.activeCampaign || (activeBatch ? { requiredStamps: activeBatch.requiredStamps, name: activeBatch.name } : null)
  const rewardName = store.products.find((product) => product.id === activeBatch?.rewardProductId)?.name

  const needle = query.trim().toLowerCase()
  const rows = (store.adminCards || [])
    .filter((entry) => {
      if (!needle) return true
      const id = String(entry.card?.id || '').toLowerCase()
      return id.includes(needle)
        || (entry.stamps || []).some((stamp) => String(stamp.code || '').toLowerCase().includes(needle))
        || (entry.rewards || []).some((reward) => String(reward.shortCode || '').toLowerCase().includes(needle))
    })
    .map((entry) => {
      const stamps = entry.stamps || []
      return {
        id: entry.card.id,
        entry,
        active: stamps.filter((stamp) => stamp.status === 'active').length,
        pending: stamps.filter((stamp) => stamp.status === 'pending').length,
        frozen: stamps.filter((stamp) => stamp.status === 'frozen').length,
      }
    })

  const selectedRow = rows.find((row) => row.id === selectedId) || rows[0] || null
  const selected = selectedRow?.entry || null
  const card = selected?.card || null
  const stamps = selected?.stamps || []
  const timeline = [...stamps].reverse().slice(0, 12)

  const showDetails = (row) => {
    setSelectedId(row.id)
    requestAnimationFrame(() => document.getElementById('admin-card-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const runAction = async (action, success, tone = 'success') => {
    try {
      const message = await action()
      setToast({ message: typeof message === 'string' ? message : success, tone })
    } catch (error) {
      setToast({ message: error.message || 'تعذر تنفيذ الإجراء', tone: 'danger' })
    }
  }

  const confirmAction = async () => {
    if (!actionModal) return
    const { type, row } = actionModal
    setActionModal(null)
    if (type === 'freeze') {
      await runAction(async () => {
        const frozen = await store.freezeCardStamps(row.id)
        return `اتجمّد ${frozen} ختم نشط`
      }, '', 'info')
    } else {
      await runAction(async () => {
        const added = await store.grantGoodwill(row.id, goodwillCount)
        return `اتضافت ${added} أختام`
      })
    }
  }

  return (
    <div className="space-y-5">
      <Toast message={toast?.message} tone={toast?.tone} onDone={() => setToast(null)} />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">كروت العملاء</h2>
            <p className="mt-1 text-xs text-brown-500">كل كارت عنده ختم واحد على الأقل. أول ختم لأي عميل بيظهر هنا.</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="بحث بالكارت أو كود جايزة أو QR" />
            <Button variant="secondary" iconLeft={ArrowsClockwise} onClick={() => store.loadAdminCards(true)}>تحديث</Button>
          </div>
        </div>
        <div className="mt-4">
          <Table
            columns={[
              { key: 'card', label: 'الكارت', render: (row) => <span className="code font-bold text-burgundy-500">{row.id}</span> },
              { key: 'status', label: 'الحالة', render: (row) => <StatusPill status={row.entry.card.status === 'active' ? 'active' : 'void'}>{row.entry.card.status === 'active' ? 'نشط' : 'موقوف'}</StatusPill> },
              {
                key: 'stamps',
                label: 'الأختام',
                render: (row) => (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    <span className="text-success">نشط {row.active}</span>
                    <span className="text-warning">معلّق {row.pending}</span>
                    <span className="text-brown-500">مجمّد {row.frozen}</span>
                  </div>
                ),
              },
              { key: 'cycles', label: 'الدورات', render: (row) => <span className="num">{row.entry.card.completedCycles}</span> },
              {
                key: 'actions',
                label: 'إجراءات',
                render: (row) => (
                  <div className="flex flex-wrap gap-1">
                    <Button variant="ghost" size="sm" iconLeft={UserCircle} onClick={() => showDetails(row)}>تفاصيل</Button>
                    <Button variant="secondary" size="sm" iconLeft={Snowflake} disabled={!row.active} onClick={() => { setSelectedId(row.id); setActionModal({ type: 'freeze', row }) }}>تجميد</Button>
                    <Button variant="secondary" size="sm" iconLeft={Plus} disabled={Boolean(row.entry.card.goodwillStampsGranted)} onClick={() => { setSelectedId(row.id); setActionModal({ type: 'goodwill', row }) }}>تعويض</Button>
                  </div>
                ),
              },
            ]}
            rows={rows}
            empty="لا توجد كروت بها أختام بعد."
          />
        </div>
      </Card>

      {selected ? (
        <div id="admin-card-details" className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="code text-lg font-bold text-burgundy-500">{card.id}</p>
                  <p className="text-xs text-brown-500">كارت مجهول · {card.completedCycles} دورات مكتملة</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill status={card.status === 'active' ? 'active' : 'void'}>{card.status === 'active' ? 'نشط' : 'موقوف'}</StatusPill>
                  <Button variant="ghost" size="sm" iconLeft={ArrowsClockwise} onClick={() => store.loadAdminCards(true)}>تحديث</Button>
                </div>
              </div>
            </Card>
            <div className="mx-auto max-w-md">
              <StampCard stamps={stamps} campaign={campaign} rewardName={rewardName || 'كابتشينو'} />
            </div>
            <Card>
              <h2 className="mb-4 font-display text-xl font-bold">Timeline الأحداث</h2>
              <div className="space-y-2">
                {timeline.length ? timeline.map((stamp) => (
                  <div key={stamp.id} className="flex items-center justify-between rounded-md bg-cream-50 px-4 py-3 text-sm">
                    <span className="flex items-center gap-2">
                      <span className={`size-2 rounded-full ${stamp.status === 'active' ? 'bg-success' : stamp.status === 'pending' ? 'bg-warning' : 'bg-brown-500'}`} />
                      {stamp.status === 'active' ? 'ختم مفعّل' : stamp.status === 'pending' ? 'ختم معلّق' : stamp.status === 'frozen' ? 'ختم مجمّد' : stamp.status === 'void' ? 'ختم ملغي' : 'ختم مستهلك'}
                    </span>
                    <span className="num text-xs text-brown-500">{formatDate(stamp.day)}</span>
                  </div>
                )) : <Notice tone="info">لا توجد أحداث لهذا الكارت.</Notice>}
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            <Card>
              <h2 className="mb-4 font-display text-xl font-bold">إجراءات الكارت المحدد</h2>
              <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-md bg-success/10 px-2 py-3"><p className="num text-lg font-bold text-success">{selectedRow.active}</p><p className="text-brown-500">نشط</p></div>
                <div className="rounded-md bg-warning/10 px-2 py-3"><p className="num text-lg font-bold text-warning">{selectedRow.pending}</p><p className="text-brown-500">معلّق</p></div>
                <div className="rounded-md bg-brown-500/10 px-2 py-3"><p className="num text-lg font-bold text-brown-700">{selectedRow.frozen}</p><p className="text-brown-500">مجمّد</p></div>
              </div>
              <div className="space-y-2">
                <Button full variant={card.status === 'active' ? 'danger' : 'primary'} onClick={() => runAction(async () => { await store.suspendCard(card.id, card.status === 'active' ? 'suspended' : 'active'); return 'اتحدّثت حالة الكارت' }, '', 'info')}>
                  {card.status === 'active' ? 'إيقاف الكارت' : 'تفعيل الكارت'}
                </Button>
                <Button full variant="secondary" iconLeft={Snowflake} disabled={!selectedRow.active} onClick={() => setActionModal({ type: 'freeze', row: selectedRow })}>تجميد الأختام النشطة</Button>
                <Button full variant="secondary" iconLeft={ArrowsClockwise} disabled={!selectedRow.frozen} onClick={() => runAction(async () => { await store.transferFrozenStamps(card.id); return 'اتنقلت الأختام المجمّدة' })}>نقل الأختام المجمّدة</Button>
                <Button full variant="secondary" iconLeft={Plus} disabled={Boolean(card.goodwillStampsGranted)} onClick={() => setActionModal({ type: 'goodwill', row: selectedRow })}>اختام تعويض</Button>
                {card.goodwillStampsGranted ? <p className="text-xs text-brown-500">استُخدمت مرة واحدة لهذا الكارت.</p> : null}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Notice tone="info" icon={MagnifyingGlass}>مفيش كروت مطابقة للبحث.</Notice>
      )}

      <Modal open={Boolean(actionModal)} onClose={() => setActionModal(null)} title={actionModal?.type === 'freeze' ? 'تجميد الأختام النشطة' : 'اختام تعويض'}>
        {actionModal?.type === 'freeze' ? (
          <>
            <p className="text-sm leading-7 text-brown-700">هيتم تجميد <bdi className="num font-bold">{actionModal.row.active}</bdi> ختم نشط في الكارت <bdi className="code font-bold">{actionModal.row.id}</bdi>. الأختام المعلّقة مش هتتأثر، وتقدر ترجعها من «نقل الأختام المجمّدة».</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setActionModal(null)}>إلغاء</Button>
              <Button variant="danger" onClick={confirmAction}>تأكيد التجميد</Button>
            </div>
          </>
        ) : (
          <>
            <Notice tone="warning">حد أقصى 3 أختام، مرة واحدة لكل كارت، ومع سبب مسجّل في سجل العمليات.</Notice>
            <Field label="عدد الأختام" className="mt-4"><Select value={goodwillCount} onChange={(event) => setGoodwillCount(Number(event.target.value))}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></Select></Field>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setActionModal(null)}>إلغاء</Button>
              <Button onClick={confirmAction}>تأكيد</Button>
            </div>
          </>
        )}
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
