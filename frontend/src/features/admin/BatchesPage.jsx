import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Copy, Download, DotsThreeVertical, Eye, Pause, PencilSimple, Play, Plus, Trash } from '@phosphor-icons/react'
import { Button, Card, EmptyState, Field, Input, Modal, Notice, ProgressBar, SectionHeader, Select, StatusPill, Table } from '../../components/ui.jsx'
import { QrPrintSheet } from '../../components/QrPrintSheet.jsx'
import { BatchSimulator } from './BatchSimulator.jsx'
import { useStore } from '../../lib/store.jsx'
import { calculateBatchProfit, formatDate, money, percent, statusLabel } from '../../lib/format.js'

const statusOptions = [
  { id: 'all', label: 'كل الحالات' },
  { id: 'draft', label: 'مسودة' },
  { id: 'scheduled', label: 'مجدولة' },
  { id: 'active', label: 'نشطة' },
  { id: 'completed', label: 'مكتملة' },
  { id: 'paused', label: 'متوقفة' },
]

function newBatchDraft(products) {
  const source = products.find((p) => p.active) || products[0]
  const reward = products.find((p) => p.id !== source?.id && p.active) || products[1] || source
  return {
    name: `Batch #${String(Date.now()).slice(-3)} — ${source?.name || 'منتج'}`,
    sourceProductId: source?.id || '',
    quantity: 300,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    rewardProductId: reward?.id || '',
    requiredStamps: 10,
    targetRate: 15,
    expectedRedemption: 60,
    expectedScanRate: 70,
    status: 'draft',
  }
}

export function BatchesPage() {
  const store = useStore()
  const navigate = useNavigate()
  useEffect(() => { store.loadBatches(); store.loadProducts() }, [store.loadBatches, store.loadProducts])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState(() => newBatchDraft([]))
  const [simOpen, setSimOpen] = useState(false)
  const [printBatch, setPrintBatch] = useState(null)

  useEffect(() => {
    if (store.products.length && !draft.sourceProductId) setDraft(newBatchDraft(store.products))
  }, [store.products, draft.sourceProductId])

  const batches = useMemo(() => {
    return (store.batches || []).filter((batch) => {
      const source = store.products.find((p) => p.id === batch.sourceProductId)
      const reward = store.products.find((p) => p.id === batch.rewardProductId)
      const hay = `${batch.name} ${batch.code} ${source?.name || ''} ${reward?.name || ''}`.toLowerCase()
      return (!query || hay.includes(query.toLowerCase())) && (status === 'all' || batch.status === status)
    })
  }, [store.batches, store.products, query, status])

  const totals = useMemo(() => {
    const all = store.batches || []
    return {
      total: all.length,
      active: all.filter((b) => b.status === 'active').length,
      qr: all.reduce((sum, b) => sum + Number(b.quantity || 0), 0),
      used: all.reduce((sum, b) => sum + Number(b.used || 0), 0),
    }
  }, [store.batches])

  const sourceProduct = store.products.find((p) => p.id === draft.sourceProductId)
  const rewardProduct = store.products.find((p) => p.id === draft.rewardProductId)
  const calc = calculateBatchProfit({
    sourceProduct,
    rewardProduct,
    stamps: draft.requiredStamps,
    targetRate: draft.targetRate,
    redemptionRate: draft.expectedRedemption,
    quantity: draft.quantity,
    scanRate: draft.expectedScanRate,
  })

  const openCreate = () => {
    setEditingId(null)
    setDraft(newBatchDraft(store.products))
    setFormOpen(true)
  }
  const openEdit = (batch) => {
    setEditingId(batch.id)
    setDraft({ ...batch, startDate: String(batch.startDate || '').slice(0, 10), endDate: String(batch.endDate || '').slice(0, 10) })
    setFormOpen(true)
  }
  const save = (event) => {
    event.preventDefault()
    const payload = { ...draft, quantity: Number(draft.quantity || 0) }
    if (editingId) store.updateBatch(editingId, payload)
    else store.createBatch({ ...payload, status: payload.status || 'active' })
    setFormOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="إجمالي الدفعات" value={totals.total} note="كل دفعات QR" />
        <SummaryCard label="الدفعات النشطة" value={totals.active} note="قابلة للعمل الآن" />
        <SummaryCard label="إجمالي أكواد QR" value={totals.qr} note="الكمية المتوقعة" />
        <SummaryCard label="الأكواد المستخدمة" value={totals.used} note={percent(totals.qr ? (totals.used / totals.qr) * 100 : 0)} />
      </div>

      <Card>
        <SectionHeader
          title="إدارة دفعات QR"
          subtitle="كل دفعة مرتبطة بمنتج مصدر واحد وجايزة واحدة"
          action={<Button iconLeft={Plus} onClick={openCreate}>+ إنشاء Batch جديدة</Button>}
        />
        <div className="mb-4 grid gap-3 md:grid-cols-[1fr_220px]">
          <Field label="بحث"><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="اسم الدفعة، الكود، أو المنتج" /></Field>
          <Field label="الحالة">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>{statusOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select>
          </Field>
        </div>
        <Table
          columns={[
            { key: 'name', label: 'الدفعة', render: (row) => <button type="button" onClick={() => navigate(`/admin/batches/${row.id}`)} className="text-start"><p className="font-bold text-burgundy-500">{row.name}</p><p className="code text-xs text-brown-500">{row.code}</p></button> },
            { key: 'source', label: 'منتج QR', render: (row) => <ProductCell product={store.products.find((p) => p.id === row.sourceProductId)} /> },
            { key: 'reward', label: 'الجايزة', render: (row) => store.products.find((p) => p.id === row.rewardProductId)?.name || '—' },
            { key: 'stamps', label: 'الأختام', render: (row) => <span className="num font-bold">{row.requiredStamps}</span> },
            { key: 'qty', label: 'أكواد QR', render: (row) => <span className="num">{row.used} / {row.quantity}</span> },
            { key: 'usage', label: 'الاستخدام', render: (row) => <div className="min-w-32"><div className="mb-1 flex justify-between text-xs"><span className="num">{percent(row.quantity ? (row.used / row.quantity) * 100 : 0)}</span></div><ProgressBar value={row.used} max={row.quantity || 1} /></div> },
            { key: 'status', label: 'الحالة', render: (row) => <StatusPill status={row.status}>{statusLabel(row.status)}</StatusPill> },
            { key: 'date', label: 'تاريخ الإنشاء', render: (row) => formatDate(row.createdAt || row.startDate) },
            { key: 'actions', label: 'إجراءات', render: (row) => <BatchActions row={row} onView={() => navigate(`/admin/batches/${row.id}`)} onEdit={() => openEdit(row)} onDuplicate={() => store.duplicateBatch(row.id)} onToggle={() => store.setBatchStatus(row.id, row.status === 'active' ? 'paused' : 'active')} onDelete={() => store.deleteBatch(row.id)} onPrint={() => setPrintBatch(row)} /> },
          ]}
          rows={batches}
          empty="لا توجد دفعات مطابقة"
          rowClassName={(row) => row.status === 'scheduled' ? 'opacity-55 saturate-50' : ''}
        />
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? 'تعديل دفعة QR' : 'إنشاء Batch جديدة'} size="lg">
        <form onSubmit={save} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="اسم الدفعة"><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required /></Field>
            <Field label="الكمية المتوقعة لأكواد QR"><Input type="number" min={1} value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })} dir="ltr" className="text-start" /></Field>
            <Field label="منتج QR المصدر">
              <Select value={draft.sourceProductId} onChange={(e) => setDraft({ ...draft, sourceProductId: e.target.value, name: draft.name.includes('—') ? draft.name : `Batch — ${store.products.find((p) => p.id === e.target.value)?.name || ''}` })}>
                {store.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="حالة الدفعة">
              <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
                {statusOptions.filter((o) => o.id !== 'all').map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </Select>
            </Field>
            <Field label="تاريخ البداية"><Input type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} dir="ltr" /></Field>
            <Field label="تاريخ النهاية"><Input type="date" value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} dir="ltr" /></Field>
          </div>

          {sourceProduct ? (
            <div className="rounded-lg border border-cream-border-200 bg-cream-50 p-4">
              <p className="mb-3 text-sm font-bold text-brown-900">معلومات منتج QR المصدر</p>
              <div className="grid gap-3 sm:grid-cols-3 text-sm">
                <Info label="سعر البيع" value={money(sourceProduct.price)} />
                <Info label="تكلفة المنتج" value={money(sourceProduct.price - sourceProduct.profit)} />
                <Info label="ربح الوحدة" value={money(sourceProduct.profit)} tone="text-success" />
              </div>
            </div>
          ) : null}

          <div className="rounded-lg border border-gold-400/30 bg-gold-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-brown-900">محاكاة الأرباح</p>
                <p className="text-xs text-brown-500">اختار الجايزة وعدد الأختام وراجع التأثير قبل الحفظ.</p>
              </div>
              <Button type="button" variant="secondary" onClick={() => setSimOpen(true)}>محاكاة الأرباح</Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4 text-sm">
              <Info label="الجايزة" value={rewardProduct?.name || '—'} />
              <Info label="الأختام المطلوبة" value={draft.requiredStamps} />
              <Info label="إعادة الاستثمار" value={percent(calc.actualRate * 100)} tone={calc.actualRate * 100 > draft.targetRate ? 'text-danger' : 'text-success'} />
              <Info label="صافي الربح التقديري" value={money(calc.netProfit.toFixed(0))} />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>إلغاء</Button>
            <Button type="submit">{editingId ? 'حفظ التعديلات' : 'إنشاء الدفعة'}</Button>
          </div>
        </form>
      </Modal>

      <BatchSimulator
        open={simOpen}
        onClose={() => setSimOpen(false)}
        products={store.products}
        batch={draft}
        onApply={(config) => { setDraft((prev) => ({ ...prev, ...config })); setSimOpen(false) }}
      />

      {printBatch ? <QrPrintSheet key={printBatch.id} batch={printBatch} onClose={() => setPrintBatch(null)} /> : null}
    </div>
  )
}

function SummaryCard({ label, value, note }) {
  return <Card><p className="text-sm text-brown-500">{label}</p><p className="num mt-2 font-display text-4xl font-extrabold text-burgundy-500">{value}</p><p className="mt-1 text-xs text-brown-500">{note}</p></Card>
}

function Info({ label, value, tone = 'text-brown-900' }) {
  return <div className="rounded-md bg-paper p-3"><p className="text-xs text-brown-500">{label}</p><p className={`num mt-1 font-bold ${tone}`}>{value}</p></div>
}

function ProductCell({ product }) {
  if (!product) return <span className="text-brown-500">—</span>
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-md bg-burgundy-50 font-display font-bold text-burgundy-500">{product.name.slice(0, 1)}</span>
      <div className="min-w-0"><p className="truncate font-semibold">{product.name}</p><p className="num text-xs text-brown-500">{money(product.price)}</p></div>
    </div>
  )
}

function BatchActions({ row, onView, onEdit, onDuplicate, onToggle, onDelete, onPrint }) {
  return (
    <div className="flex flex-wrap gap-1">
      <Button variant="ghost" size="sm" icon={Eye} onClick={onView}>عرض</Button>
      <Button variant="ghost" size="sm" icon={PencilSimple} onClick={onEdit}>تعديل</Button>
      <Button variant="ghost" size="sm" icon={Copy} onClick={onDuplicate}>نسخ</Button>
      {row.status !== 'draft' ? <Button variant="ghost" size="sm" icon={row.status === 'active' ? Pause : Play} onClick={onToggle}>{row.status === 'active' ? 'إيقاف' : 'تفعيل'}</Button> : null}
      {row.status === 'draft' ? <Button variant="danger" size="sm" icon={Trash} onClick={onDelete}>حذف</Button> : null}
      <Button variant="ghost" size="sm" icon={Download} onClick={onPrint}>طباعة</Button>
    </div>
  )
}
