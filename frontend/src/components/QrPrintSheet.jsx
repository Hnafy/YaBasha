import { useEffect, useMemo, useRef, useState, memo } from 'react'
import { createPortal } from 'react-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Button, Field, IconButton, Input, Select } from './ui.jsx'
import { X } from '@phosphor-icons/react'
import { pad } from '../lib/format.js'
import { apiClient } from '../lib/api.js'

const FRAME_RATIO = 1.17209
const QR_STYLE = { left: '24%', top: '24.84127%', width: '52.09302%', height: '44.44444%' }
const PAGE_W = 210
const PAGE_H = 296.5
const MARGIN = 8
const MAX_LABELS = 500
const perOptions = ['1x1', '2x2', '2x3', '3x3', '3x4', '4x5', '5x6']

const QrLabel = memo(function QrLabel({ value, width, height }) {
  return (
    <div className="qr-card" style={{ width: `${width}mm`, height: `${height}mm` }}>
      <img src="/qr-frame.png" alt="" draggable="false" />
      <QRCodeSVG value={value} size={200} level="M" bgColor="#ffffff" fgColor="#000000" marginSize={0} style={QR_STYLE} />
    </div>
  )
})

function normalizeUrl(value) {
  let url = String(value || '').trim()
  if (/^(www\.|[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|eg|io|me|app|co|info|shop|store|link|ly|gl|ee)([\/?#:]|$))/i.test(url)) url = `https://${url}`
  return url
}

function withUniqueCode(url, index) {
  return url.includes('?') ? `${url}&i=${index + 1}` : `${url}-${pad(index + 1)}`
}

export function QrPrintSheet({ batch, onClose }) {
  const [baseUrl, setBaseUrl] = useState(`${window.location.origin}/s/`)
  const [count, setCount] = useState(Math.min(MAX_LABELS, Math.max(1, batch.quantity)))
  const [per, setPer] = useState('3x4')
  const [gap, setGap] = useState(5)
  const [unique, setUnique] = useState(true)
  const [excludeUsed, setExcludeUsed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [codes, setCodes] = useState([])
  const previewRef = useRef(null)

  useEffect(() => {
    let mounted = true
    apiClient.get(`/batches/${batch.id}/codes?limit=${Math.min(1000, Math.max(1, batch.quantity || 1))}`)
      .then((data) => { if (mounted) setCodes(data.codes || []) })
      .catch(() => { if (mounted) setCodes([]) })
    return () => { mounted = false }
  }, [batch.id, batch.quantity])

  useEffect(() => {
    const preview = previewRef.current
    if (!preview) return undefined
    const pageWidthPx = (PAGE_W * 96) / 25.4
    const update = () => setZoom(Math.max(0.28, Math.min(1, (preview.clientWidth - 32) / pageWidthPx)))
    update()
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update)
      observer.observe(preview)
      return () => observer.disconnect()
    }
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const layout = useMemo(() => {
    const [cols, rows] = per.split('x').map(Number)
    const safeGap = Math.min(15, Math.max(2, Number(gap) || 5))
    const w = Math.floor(Math.min((PAGE_W - 2 * MARGIN - (cols - 1) * safeGap) / cols, (PAGE_H - 2 * MARGIN - (rows - 1) * safeGap) / rows / FRAME_RATIO) * 100) / 100
    return { cols, rows, gap: safeGap, w, h: w * FRAME_RATIO, per: cols * rows }
  }, [per, gap])

  const usedCount = useMemo(() => codes.filter((c) => c.status === 'used').length, [codes])

  const labels = useMemo(() => {
    const normalizedBase = normalizeUrl(baseUrl) || `${window.location.origin}/s/`
    const base = normalizedBase.endsWith('/') ? normalizedBase : `${normalizedBase}/`
    const total = Math.min(MAX_LABELS, Math.max(0, Math.floor(Number(count) || 0)))
    if (codes.length) {
      const pool = excludeUsed ? codes.filter((c) => c.status !== 'used') : codes
      return pool.slice(0, total).map((c) => `${base}${c.code}`)
    }
    return Array.from({ length: total }, (_, index) => (unique ? withUniqueCode(`${base}${batch.code}`, index) : `${base}${batch.code}`))
  }, [baseUrl, count, unique, codes, excludeUsed, batch.code])

  const pages = useMemo(() => {
    const result = []
    for (let index = 0; index < labels.length; index += layout.per) result.push(labels.slice(index, index + layout.per))
    return result
  }, [labels, layout.per])

  const print = async () => {
    const images = [...document.querySelectorAll('.qr-card img')]
    await Promise.all(images.map((image) => image.decode?.().catch(() => {})))
    window.print()
  }

  return createPortal(
    <div className="qr-print-root" dir="rtl">
      <aside className="qr-print-panel">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-burgundy-500">طباعة ملصقات QR</h2>
            <p className="text-xs text-brown-500">دفعة <span className="code font-bold">{batch.code}</span></p>
          </div>
          <IconButton label="إغلاق" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>

        <Field label="اللينك الأساسي" className="mb-4">
          <Input className="code text-start" dir="ltr" value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} />
        </Field>

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="العدد">
            <Input className="num text-start" dir="ltr" type="number" min="1" max={MAX_LABELS} value={count} onChange={(event) => setCount(Number(event.target.value))} />
          </Field>
          <Field label="في الصفحة">
            <Select value={per} onChange={(event) => setPer(event.target.value)}>
              {perOptions.map((option) => <option key={option} value={option}>{option.split('x').reduce((total, item) => total * Number(item), 1)}</option>)}
            </Select>
          </Field>
        </div>

        <Field label="المسافة بينهم (مم)" className="mb-4">
          <Input className="num text-start" dir="ltr" type="number" min="2" max="15" value={gap} onChange={(event) => setGap(Number(event.target.value))} />
        </Field>

        <label className="mb-3 flex cursor-pointer items-start gap-2 text-sm font-semibold text-brown-700">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-burgundy-500" checked={unique} onChange={(event) => setUnique(event.target.checked)} />
          <span>كود فريد لكل ملصق</span>
        </label>

        <label className="mb-5 flex cursor-pointer items-start gap-2 text-sm font-semibold text-brown-700">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-burgundy-500" checked={excludeUsed} onChange={(event) => setExcludeUsed(event.target.checked)} />
          <span>
            استبعاد الأكواد المستخدمة
            {usedCount > 0 ? <span className="num ms-1 text-xs font-normal text-brown-500">({usedCount})</span> : null}
          </span>
        </label>

        <div className="mb-4 rounded-md bg-cream-50 p-3 text-xs leading-6 text-brown-700">
          المجموع: <bdi className="num font-bold">{labels.length}</bdi> كود في <bdi className="num font-bold">{pages.length}</bdi> صفحة · عرض الفريم <bdi className="num font-bold">{(layout.w / 10).toFixed(1)}</bdi> سم
        </div>

        <Button full disabled={!labels.length} onClick={print}>طباعة / حفظ PDF</Button>
        <p className="mt-3 text-[11px] leading-5 text-brown-500">في شاشة الطباعة اختار A4 ومقياس 100%. جرّب امسح كود من أول ورقة قبل الطباعة.</p>
      </aside>

      <div ref={previewRef} className="qr-print-preview" dir="ltr">
        {pages.map((page, pageIndex) => (
          <section
            key={pageIndex}
            className="qr-page"
            style={{
              zoom,
              gridTemplateColumns: `repeat(${layout.cols}, ${layout.w}mm)`,
              gridAutoRows: `${layout.h}mm`,
              gap: `${layout.gap}mm`,
            }}
          >
            {page.map((value, index) => <QrLabel key={`${pageIndex}-${index}-${value}`} value={value} width={layout.w} height={layout.h} />)}
          </section>
        ))}
      </div>
    </div>,
    document.body,
  )
}
