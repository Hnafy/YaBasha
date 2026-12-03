import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowUpRight, Bell, QrCode, Receipt, Warning } from '@phosphor-icons/react'
import { Button, Card, EmptyState, Gauge, Notice, ProgressBar, SectionHeader, StatCard, StatusPill, Table } from '../../components/ui.jsx'
import { useStore } from '../../lib/store.jsx'
import { calculateBatchProfit, formatNumber, money, percent, statusLabel } from '../../lib/format.js'

export function AdminHome() {
  const store = useStore()
  const ready = store.loadedMap.batches && store.loadedMap.products && store.loadedMap.audit && store.loadedMap.reports && store.loadedMap.adminRewards && store.loadedMap.settings

  useEffect(() => {
    store.loadBatches()
    store.loadProducts()
    store.loadAudit()
    store.loadReports()
    store.loadAdminRewards()
    store.loadSettings()
  }, [store.loadBatches, store.loadProducts, store.loadAudit, store.loadReports, store.loadAdminRewards, store.loadSettings])

  if (!ready) return <div className="p-8 text-center text-brown-500">جاري تحميل الرئيسية...</div>
  const batches = store.batches || []
  const activeBatches = batches.filter((b) => b.status === 'active')
  const totalQr = batches.reduce((sum, b) => sum + Number(b.quantity || 0), 0)
  const usedQr = batches.reduce((sum, b) => sum + Number(b.used || 0), 0)
  const activeRewards = (store.adminRewards || []).filter((reward) => reward.status === 'active').length
  const spotlight = activeBatches[0] || batches[0]
  const sourceProduct = store.products.find((p) => p.id === spotlight?.sourceProductId)
  const rewardProduct = store.products.find((p) => p.id === spotlight?.rewardProductId)
  const calc = spotlight ? calculateBatchProfit({
    sourceProduct,
    rewardProduct,
    stamps: spotlight.requiredStamps,
    targetRate: spotlight.targetRate,
    redemptionRate: spotlight.expectedRedemption,
    quantity: spotlight.quantity,
    scanRate: spotlight.expectedScanRate,
  }) : null

  const dailyStamps = store.dailyStamps || []
  const topProducts = store.topProducts || []
  const stats = [
    { label: 'إجمالي الدفعات', value: formatNumber(batches.length), note: `${formatNumber(activeBatches.length)} دفعة نشطة` },
    { label: 'إجمالي أكواد QR', value: formatNumber(totalQr), note: `${formatNumber(usedQr)} كود مستخدم` },
    { label: 'جوايز سارية', value: formatNumber(activeRewards), note: 'من بيانات النظام' },
    { label: 'معدل الاستخدام', value: percent(totalQr ? (usedQr / totalQr) * 100 : 0), note: 'على مستوى كل الدفعات' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat, index) => <StatCard key={stat.label} {...stat} index={index} />)}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="min-w-0 xl:col-span-2">
          <SectionHeader
            title="الأختام يوميًا"
            subtitle="آخر 14 يوم"
            action={<Button as={Link} to="/admin/reports" variant="secondary" size="sm">التقارير</Button>}
          />
          <div className="h-56 w-full min-w-0 sm:h-64" dir="rtl">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyStamps} margin={{ top: 10, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="stampFill" x1="1" y1="0" x2="0" y2="0">
                    <stop offset="0%" stopColor="#651E2B" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#D6AA59" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9DACA" vertical={false} />
                <XAxis dataKey="day" reversed tick={{ fill: '#806B62', fontSize: 10 }} minTickGap={18} tickFormatter={(value) => value.slice(5)} />
                <YAxis width={34} tick={{ fill: '#806B62', fontSize: 10 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E9DACA', direction: 'rtl' }} />
                <Area type="monotone" dataKey="value" name="الأختام" stroke="#651E2B" strokeWidth={3} fill="url(#stampFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="min-w-0">
          <SectionHeader title="دفعة QR مميزة" subtitle={spotlight?.name || 'لا توجد دفعات'} />
          {spotlight ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 rounded-md bg-burgundy-50 p-4">
                <div className="min-w-0">
                  <p className="text-xs text-brown-500">المنتج المصدر</p>
                  <p className="truncate font-display text-xl font-bold text-burgundy-500">{sourceProduct?.name}</p>
                </div>
                <StatusPill status={spotlight.status} className="shrink-0">{statusLabel(spotlight.status)}</StatusPill>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md bg-cream-50 p-2 sm:p-3"><p className="num text-xl font-extrabold text-brown-900 sm:text-2xl">{spotlight.requiredStamps}</p><p className="text-[11px] text-brown-500">أختام</p></div>
                <div className="rounded-md bg-cream-50 p-2 sm:p-3"><p className="num text-xl font-extrabold text-brown-900 sm:text-2xl">{spotlight.targetRate}%</p><p className="text-[11px] text-brown-500">الهدف</p></div>
                <div className="rounded-md bg-cream-50 p-2 sm:p-3"><p className="num text-xl font-extrabold text-brown-900 sm:text-2xl">{spotlight.quantity}</p><p className="text-[11px] text-brown-500">QR</p></div>
              </div>
              {calc ? <Gauge value={calc.actualRate} green={store.settings.greenLimit} yellow={store.settings.yellowLimit} label="إعادة الاستثمار الفعلية" /> : null}
              <Button as={Link} to={`/admin/batches/${spotlight.id}`} full variant="secondary" size="sm">تفاصيل الدفعة</Button>
            </div>
          ) : <p className="text-sm text-brown-500">أنشئ أول دفعة QR للبدء.</p>}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="min-w-0 xl:col-span-2">
          <SectionHeader title="أحدث دفعات QR" subtitle="متابعة سريعة للحالة والاستخدام" action={<Button as={Link} to="/admin/batches" size="sm">إدارة الدفعات</Button>} />
          <div className="hidden md:block">
            <Table
              columns={[
                { key: 'name', label: 'الدفعة', render: (row) => <div><p className="font-bold text-brown-900">{row.name}</p><p className="code text-xs text-brown-500">{row.code}</p></div> },
                { key: 'source', label: 'المنتج', render: (row) => store.products.find((p) => p.id === row.sourceProductId)?.name || '—' },
                { key: 'used', label: 'الاستخدام', render: (row) => <div className="min-w-28"><div className="mb-1 flex justify-between text-xs"><span className="num">{row.used}</span><span className="num text-brown-500">{row.quantity}</span></div><ProgressBar value={row.used} max={row.quantity || 1} /></div> },
                { key: 'status', label: 'الحالة', render: (row) => <StatusPill status={row.status}>{statusLabel(row.status)}</StatusPill> },
              ]}
              rows={batches.slice(0, 5)}
            />
          </div>
          <div className="space-y-3 md:hidden">
            {batches.length ? batches.slice(0, 5).map((row) => (
              <div key={row.id} className="rounded-md border border-cream-border-200 bg-cream-50 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-brown-900">{row.name}</p>
                    <p className="code text-xs text-brown-500">{row.code}</p>
                  </div>
                  <StatusPill status={row.status} className="shrink-0">{statusLabel(row.status)}</StatusPill>
                </div>
                <p className="mt-1.5 truncate text-xs text-brown-500">{store.products.find((p) => p.id === row.sourceProductId)?.name || '—'}</p>
                <div className="mt-2">
                  <div className="mb-1 flex justify-between text-xs"><span className="num">{row.used}</span><span className="num text-brown-500">{row.quantity}</span></div>
                  <ProgressBar value={row.used} max={row.quantity || 1} />
                </div>
              </div>
            )) : <EmptyState title="لا توجد بيانات" />}
          </div>
        </Card>

        <div className="min-w-0 space-y-5">
          <Card>
            <SectionHeader title="أكتر المنتجات مسحًا" />
            <div className="space-y-4">
              {topProducts.map((product) => (
                <div key={product.id}>
                  <div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="min-w-0 truncate font-semibold">{product.name}</span><span className="num shrink-0 text-xs text-brown-500">{product.actual}% فعلي</span></div>
                  <div className="h-2.5 rounded-full bg-cream-50">
                    <div className="h-full rounded-full bg-gradient-to-l from-gold-500 to-gold-400" style={{ width: `${product.actual}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <SectionHeader title="آخر العمليات" />
            <div className="space-y-3">
              {store.audit.slice(0, 5).map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 border-b border-cream-border-200 pb-3 last:border-0 last:pb-0">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-burgundy-50 text-burgundy-500"><Bell size={16} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brown-900">{entry.action} · {entry.target}</p>
                    <p className="text-[11px] text-brown-500">{entry.user}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {spotlight && calc?.actualRate * 100 > spotlight.targetRate ? (
        <Notice tone="warning" icon={Warning}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>الدفعة {spotlight.name} تتجاوز هدف إعادة الاستثمار. راجع محاكاة الربح قبل الطباعة.</span>
            <Button as={Link} to={`/admin/batches/${spotlight.id}`} size="sm">مراجعة الدفعة</Button>
          </div>
        </Notice>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { to: '/admin/batches', icon: QrCode, label: 'إنشاء دفعة جديدة', text: 'حدد منتج QR وجايزة واختبر الربح' },
          { to: '/admin/rewards', icon: Receipt, label: 'متابعة الجوايز', text: 'راجع الجوايز الصادرة والمستبدلة' },
          { to: '/admin/reports', icon: ArrowUpRight, label: 'تقارير الأداء', text: 'المتوقع مقابل الفعلي' },
        ].map((item) => (
          <Link key={item.label} to={item.to} className="flex items-center gap-3 rounded-lg border border-gold-400/40 bg-gold-50 p-4 text-sm">
            <item.icon size={22} className="shrink-0 text-gold-700" />
            <span className="min-w-0 flex-1"><span className="block truncate font-bold text-brown-900">{item.label}</span><span className="text-xs text-brown-500">{item.text}</span></span>
            <ArrowUpRight size={18} className="shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  )
}
