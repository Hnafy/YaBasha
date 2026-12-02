import { useEffect, useMemo, useState } from 'react'
import { CheckCircle, MagicWand, Warning } from '@phosphor-icons/react'
import { Button, Card, Field, Input, Modal, Notice, ProgressBar, SectionHeader, Select, Slider, StatusPill } from '../../components/ui.jsx'
import { calculateBatchProfit, clamp, money, percent } from '../../lib/format.js'

export function BatchSimulator({ open, onClose, products, batch, onApply }) {
  const sourceProduct = products.find((p) => p.id === batch?.sourceProductId)
  const [rewardProductId, setRewardProductId] = useState(batch?.rewardProductId || products[0]?.id)
  const [requiredStamps, setRequiredStamps] = useState(batch?.requiredStamps || 10)
  const [targetRate, setTargetRate] = useState(batch?.targetRate ?? 15)
  const [expectedRedemption, setExpectedRedemption] = useState(batch?.expectedRedemption ?? 60)
  const [expectedScanRate, setExpectedScanRate] = useState(batch?.expectedScanRate ?? 70)
  const [mode, setMode] = useState('reward')

  useEffect(() => {
    if (!open || !batch) return
    setRewardProductId(batch.rewardProductId || products[0]?.id)
    setRequiredStamps(batch.requiredStamps || 10)
    setTargetRate(batch.targetRate ?? 15)
    setExpectedRedemption(batch.expectedRedemption ?? 60)
    setExpectedScanRate(batch.expectedScanRate ?? 70)
  }, [open, batch, products])

  const rewardProduct = products.find((p) => p.id === rewardProductId)
  const calc = calculateBatchProfit({
    sourceProduct,
    rewardProduct,
    stamps: requiredStamps,
    targetRate,
    redemptionRate: expectedRedemption,
    quantity: batch?.quantity || 0,
    scanRate: expectedScanRate,
  })

  const recommendations = useMemo(() => {
    if (!sourceProduct) return []
    return products
      .filter((p) => p.active && p.id !== sourceProduct.id)
      .map((product) => {
        const suggested = Math.max(1, Math.ceil(Math.max(0, product.price - product.profit) / ((sourceProduct.profit * clamp(targetRate, 1, 100)) / 100 || 1)))
        const c = calculateBatchProfit({ sourceProduct, rewardProduct: product, stamps: suggested, targetRate, redemptionRate: expectedRedemption, quantity: batch?.quantity || 0, scanRate: expectedScanRate })
        const diff = Math.abs(c.actualRate * 100 - targetRate)
        return { product, suggested, calc: c, diff, ok: c.actualRate * 100 <= targetRate }
      })
      .sort((a, b) => (a.ok === b.ok ? a.diff - b.diff : a.ok ? -1 : 1))
      .slice(0, 4)
  }, [products, sourceProduct, targetRate, expectedRedemption, expectedScanRate, batch?.quantity])

  const applySmartStamps = () => setRequiredStamps(calc.suggested)
  const profitable = calc.actualRate * 100 <= targetRate

  return (
    <Modal open={open} onClose={onClose} title="محاكي أرباح الدفعة" size="lg">
      <div className="space-y-5">
        <Card className="bg-cream-50">
          <SectionHeader title="معلومات المنتج المصدر" subtitle="محملة تلقائيًا من الدفعة" />
          <div className="grid gap-3 sm:grid-cols-4 text-sm">
            <Info label="المنتج" value={sourceProduct?.name || '—'} />
            <Info label="سعر البيع" value={money(sourceProduct?.price || 0)} />
            <Info label="تكلفة المنتج" value={money((sourceProduct?.price || 0) - (sourceProduct?.profit || 0))} />
            <Info label="ربح الوحدة" value={money(sourceProduct?.profit || 0)} tone="text-success" />
          </div>
        </Card>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <SectionHeader title="إعداد الجايزة" subtitle="قدّر الأرقام قبل اعتماد الدفعة" />
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant={mode === 'reward' ? 'primary' : 'secondary'} onClick={() => setMode('reward')}>اختيار ذكي للجايزة</Button>
                <Button type="button" size="sm" variant={mode === 'stamps' ? 'primary' : 'secondary'} onClick={() => setMode('stamps')}>حساب الأختام ذكيًا</Button>
              </div>

              <Field label="منتج الجايزة">
                <Select value={rewardProductId} onChange={(e) => { setRewardProductId(e.target.value); if (mode === 'stamps') setTimeout(applySmartStamps, 0) }}>
                  {products.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name} — تكلفة {money(p.price - p.profit)}</option>)}
                </Select>
              </Field>
              <Field label="عدد الأختام المطلوبة">
                <div className="flex gap-2">
                  <Input type="number" min={1} value={requiredStamps} onChange={(e) => setRequiredStamps(Math.max(1, Number(e.target.value) || 1))} dir="ltr" className="text-start" />
                  <Button type="button" variant="secondary" iconLeft={MagicWand} onClick={applySmartStamps}>اقتراح</Button>
                </div>
              </Field>
              <Slider label="نسبة إعادة الاستثمار المستهدفة" value={targetRate} min={5} max={50} suffix="%" onChange={setTargetRate} />
              <Slider label="معدل استبدال الجوايز المتوقع" value={expectedRedemption} min={0} max={100} suffix="%" onChange={setExpectedRedemption} />
              <Slider label="معدل مسح QR المتوقع" value={expectedScanRate} min={10} max={100} suffix="%" onChange={setExpectedScanRate} />

              <Notice tone={profitable ? 'success' : 'warning'} icon={profitable ? CheckCircle : Warning}>
                {profitable ? `الإعداد مناسب للهدف. المقترح ${calc.suggested} ختم.` : `الإعداد يتجاوز هدف إعادة الاستثمار. المقترح ${calc.suggested} ختم أو جايزة أقل تكلفة.`}
              </Notice>
            </div>
          </Card>

          <Card>
            <SectionHeader title="تحليل الربحية" subtitle="تقديري — يعتمد على معدلات المسح والاستبدال" />
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <Info label="ربح منتج المصدر" value={money(calc.sourceProfit)} />
              <Info label="إجمالي ربح المصدر المتوقع" value={money(calc.totalSourceProfit.toFixed(0))} />
              <Info label="عدد الجوايز المتوقع" value={calc.expectedRewards.toFixed(1)} />
              <Info label="تكلفة الجوايز المتوقعة" value={money(calc.expectedRewardCost.toFixed(0))} />
              <Info label="إعادة الاستثمار الفعلية" value={percent(calc.actualRate * 100)} tone={profitable ? 'text-success' : 'text-danger'} />
              <Info label="صافي الربح التقديري" value={money(calc.netProfit.toFixed(0))} tone={calc.netProfit >= 0 ? 'text-success' : 'text-danger'} />
              <Info label="أسوأ حالة (100% استبدال)" value={money(calc.worstRewardCost.toFixed(0))} tone="text-warning" />
              <Info label="الأختام المقترحة" value={calc.suggested} />
            </div>
            <div className="mt-4 space-y-3">
              <BarLine label="تكلفة متوقعة" value={calc.expectedRewardCost} max={Math.max(calc.worstRewardCost, 1)} tone="bg-gold-500" />
              <BarLine label="أسوأ حالة" value={calc.worstRewardCost} max={Math.max(calc.worstRewardCost, 1)} tone="bg-danger" />
            </div>
            <p className="mt-4 text-xs leading-6 text-brown-500">هذه تقديرات وليست ضمانًا. ليس كل أكواد QR سيتم مسحها بالضرورة.</p>
          </Card>
        </div>

        {mode === 'reward' ? (
          <Card>
            <SectionHeader title="توصيات ذكية للجوايز" subtitle="مرتبة حسب ملاءمة الهدف وربحية الدفعة" />
            <div className="grid gap-3 md:grid-cols-2">
              {recommendations.map(({ product, suggested, calc: c, ok }) => (
                <button key={product.id} type="button" onClick={() => { setRewardProductId(product.id); setRequiredStamps(suggested) }} className="rounded-lg border border-cream-border-200 bg-paper p-4 text-start hover:border-gold-400">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-bold text-brown-900">{product.name}</p><p className="text-xs text-brown-500">تكلفة الجايزة {money(product.price - product.profit)}</p></div>
                    <StatusPill status={ok ? 'active' : 'paused'}>{ok ? 'مناسب' : 'مرتفع'}</StatusPill>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <span>أختام مقترحة: <b className="num">{suggested}</b></span>
                    <span>إعادة الاستثمار: <b className="num">{percent(c.actualRate * 100)}</b></span>
                    <span>تكلفة متوقعة: <b className="num">{money(c.expectedRewardCost.toFixed(0))}</b></span>
                    <span>صافي: <b className="num">{money(c.netProfit.toFixed(0))}</b></span>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button onClick={() => onApply({ rewardProductId, requiredStamps, targetRate, expectedRedemption, expectedScanRate })}>اعتماد إعدادات الدفعة</Button>
        </div>
      </div>
    </Modal>
  )
}

function Info({ label, value, tone = 'text-brown-900' }) {
  return <div className="rounded-md bg-paper p-3"><p className="text-xs text-brown-500">{label}</p><p className={`num mt-1 font-bold ${tone}`}>{value}</p></div>
}
function BarLine({ label, value, max, tone }) {
  return <div><div className="mb-1 flex justify-between text-xs"><span>{label}</span><span className="num font-bold">{money(value.toFixed(0))}</span></div><div className="h-2.5 rounded-full bg-cream-50"><div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, (value / (max || 1)) * 100)}%` }} /></div></div>
}
