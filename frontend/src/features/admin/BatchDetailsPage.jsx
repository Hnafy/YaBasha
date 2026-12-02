import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Download, PencilSimple } from '@phosphor-icons/react'
import { Button, Card, EmptyState, Field, Input, Modal, ProgressBar, SectionHeader, Select, StatusPill } from '../../components/ui.jsx'
import { QrPrintSheet } from '../../components/QrPrintSheet.jsx'
import { BatchSimulator } from './BatchSimulator.jsx'
import { useStore } from '../../lib/store.jsx'
import { calculateBatchProfit, formatDate, money, percent, statusLabel } from '../../lib/format.js'

export function BatchDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  useEffect(() => { store.loadBatches(); store.loadProducts() }, [store.loadBatches, store.loadProducts])
  const batch = store.batches.find((item) => item.id === id)
  const [editOpen, setEditOpen] = useState(false)
  const [simOpen, setSimOpen] = useState(false)
  const [printOpen, setPrintOpen] = useState(false)
  const [draft, setDraft] = useState(batch)

  const source = store.products.find((p) => p.id === batch?.sourceProductId)
  const reward = store.products.find((p) => p.id === batch?.rewardProductId)
  const calc = useMemo(() => batch ? calculateBatchProfit({ sourceProduct: source, rewardProduct: reward, stamps: batch.requiredStamps, targetRate: batch.targetRate, redemptionRate: batch.expectedRedemption, quantity: batch.quantity, scanRate: batch.expectedScanRate }) : null, [batch, source, reward])

  if (!batch) {
    return <EmptyState title="الدفعة غير موجودة" description="قد تكون الدفعة حُذفت أو الرابط غير صحيح." action={<Button as={Link} to="/admin/batches">رجوع لدفعات QR</Button>} />
  }

  const openEdit = () => { setDraft({ ...batch, startDate: String(batch.startDate).slice(0, 10), endDate: String(batch.endDate).slice(0, 10) }); setEditOpen(true) }
  const save = (e) => { e.preventDefault(); store.updateBatch(batch.id, { ...draft, quantity: Number(draft.quantity || 0) }); setEditOpen(false) }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" iconLeft={ArrowRight} onClick={() => navigate('/admin/batches')}>رجوع لدفعات QR</Button>
        <div className="flex gap-2"><Button variant="secondary" icon={Download} onClick={() => setPrintOpen(true)}>طباعة QR</Button><Button icon={PencilSimple} onClick={openEdit}>تعديل الدفعة</Button></div>
      </div>

      <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-4 ${batch.status === 'scheduled' ? 'opacity-55 saturate-50' : ''}`}>
        <InfoCard label="الحالة" value={<StatusPill status={batch.status}>{statusLabel(batch.status)}</StatusPill>} />
        <InfoCard label="أكواد QR" value={<span className="num">{batch.used} / {batch.quantity}</span>} />
        <InfoCard label="الأختام المطلوبة" value={<span className="num">{batch.requiredStamps}</span>} />
        <InfoCard label="إعادة الاستثمار الفعلية" value={<span className="num">{percent((calc?.actualRate || 0) * 100)}</span>} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionHeader title={batch.name} subtitle={`كود الدفعة ${batch.code}`} />
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <Detail label="منتج QR المصدر" value={source?.name} />
            <Detail label="جايزة العميل" value={reward?.name} />
            <Detail label="تاريخ البداية" value={formatDate(batch.startDate)} />
            <Detail label="تاريخ النهاية" value={formatDate(batch.endDate)} />
            <Detail label="تاريخ الإنشاء" value={formatDate(batch.createdAt || batch.startDate)} />
            <Detail label="معدل مسح QR المتوقع" value={percent(batch.expectedScanRate)} />
          </div>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-sm"><span>استخدام أكواد QR</span><span className="num font-bold">{percent(batch.quantity ? (batch.used / batch.quantity) * 100 : 0)}</span></div>
            <ProgressBar value={batch.used} max={batch.quantity || 1} />
          </div>
        </Card>

        <Card>
          <SectionHeader title="ملخص الربحية" subtitle="تقديري" action={<Button size="sm" variant="secondary" onClick={() => setSimOpen(true)}>محاكاة</Button>} />
          <div className="space-y-3 text-sm">
            <Detail label="ربح منتج المصدر" value={money(calc?.sourceProfit || 0)} />
            <Detail label="تكلفة الجايزة المتوقعة" value={money(calc?.expectedRewardCost?.toFixed(0) || 0)} />
            <Detail label="أسوأ حالة" value={money(calc?.worstRewardCost?.toFixed(0) || 0)} />
            <Detail label="صافي الربح التقديري" value={money(calc?.netProfit?.toFixed(0) || 0)} />
          </div>
        </Card>
      </div>

      <Card>
        <SectionHeader title="التايم لاين" />
        <div className="grid gap-3 sm:grid-cols-3 text-sm">
          <Detail label="الإنشاء" value={formatDate(batch.createdAt || batch.startDate)} />
          <Detail label="البداية" value={formatDate(batch.startDate)} />
          <Detail label="النهاية" value={formatDate(batch.endDate)} />
        </div>
      </Card>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="تعديل الدفعة" size="lg">
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="اسم الدفعة"><Input value={draft?.name || ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field label="الكمية"><Input type="number" min={1} value={draft?.quantity || 0} onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })} dir="ltr" className="text-start" /></Field>
            <Field label="منتج QR المصدر"><Select value={draft?.sourceProductId || ''} onChange={(e) => setDraft({ ...draft, sourceProductId: e.target.value })}>{store.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
            <Field label="الحالة"><Select value={draft?.status || 'draft'} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>{['draft', 'scheduled', 'active', 'completed', 'paused'].map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</Select></Field>
            <Field label="البداية"><Input type="date" value={draft?.startDate || ''} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} dir="ltr" /></Field>
            <Field label="النهاية"><Input type="date" value={draft?.endDate || ''} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} dir="ltr" /></Field>
          </div>
          <div className="rounded-md bg-cream-50 p-4 text-sm text-brown-700">الجايزة والأختام: <b>{reward?.name}</b> · <b className="num">{batch.requiredStamps}</b> ختم. استخدم المحاكاة لتعديل الإعدادات.</div>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>إلغاء</Button><Button type="submit">حفظ</Button></div>
        </form>
      </Modal>

      <BatchSimulator open={simOpen} onClose={() => setSimOpen(false)} products={store.products} batch={batch} onApply={(config) => { store.updateBatch(batch.id, config); setSimOpen(false) }} />
      {printOpen ? <QrPrintSheet batch={batch} onClose={() => setPrintOpen(false)} /> : null}
    </div>
  )
}

function InfoCard({ label, value }) { return <Card><p className="text-xs text-brown-500">{label}</p><div className="mt-2 font-display text-2xl font-extrabold text-burgundy-500">{value}</div></Card> }
function Detail({ label, value }) { return <div className="rounded-md bg-cream-50 p-3"><p className="text-xs text-brown-500">{label}</p><p className="mt-1 font-semibold text-brown-900">{value || '—'}</p></div> }
