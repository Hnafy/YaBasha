import { motion, useReducedMotion } from 'framer-motion'
import { Check, X, Warning, Info, CaretLeft, CaretDown } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { statusLabel } from '../lib/format.js'

const variants = {
  primary: 'bg-burgundy-500 text-white hover:bg-burgundy-600 shadow-md',
  secondary: 'bg-paper text-brown-900 border border-cream-border-300 hover:bg-gold-50',
  ghost: 'bg-transparent text-brown-700 hover:bg-cream-50',
  danger: 'bg-transparent text-danger border border-danger hover:bg-danger-bg',
  gold: 'bg-gradient-to-l from-gold-500 to-gold-400 text-burgundy-950 hover:brightness-105 shadow-md',
  success: 'bg-success text-white hover:brightness-110',
}

const sizes = {
  sm: 'h-10 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
  xl: 'h-14 px-6 text-lg',
}

const fieldBase = 'h-11 min-w-0 w-full rounded-sm border border-cream-border-300 bg-cream-50 px-3 text-base text-brown-900 outline-none transition focus:border-gold-500 focus:ring-3 focus:ring-gold-400/40 disabled:cursor-not-allowed disabled:opacity-60'

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  as: Component = 'button',
  icon: Icon,
  iconLeft: IconLeft,
  full = false,
  ...props
}) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-md font-semibold transition duration-150 active:scale-[0.97] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${full ? 'w-full' : ''} ${className}`
  return (
    <Component className={classes} {...props}>
      {IconLeft ? <IconLeft size={18} weight="fill" /> : null}
      {children}
      {Icon ? <Icon size={18} weight="fill" /> : null}
    </Component>
  )
}

export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`grid size-11 place-items-center rounded-md border border-cream-border-300 bg-paper text-burgundy-500 transition hover:bg-gold-50 focus-visible:outline-3 focus-visible:outline-gold-400 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function StatusPill({ status, children, className = '' }) {
  const tones = {
    active: 'bg-gold-50 text-gold-700 border border-gold-400',
    redeemed: 'bg-success-bg text-success border border-success/25',
    expired: 'bg-brown-500/10 text-brown-500 border border-brown-500/20',
    void: 'bg-danger-bg text-danger border border-danger/20',
    unused: 'bg-cream-50 text-brown-500 border border-cream-border-200',
    used: 'bg-success-bg text-success border border-success/25',
    frozen: 'bg-brown-500/10 text-brown-700 border border-brown-500/20',
    pending: 'bg-warning-bg text-warning border border-warning/20',
    ready: 'bg-burgundy-50 text-burgundy-500 border border-burgundy-500/20',
  }
  return (
    <span className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${tones[status] || tones.active} ${className}`}>
      {status === 'active' ? <Check size={14} weight="bold" /> : null}
      {status === 'void' || status === 'expired' ? <X size={14} weight="bold" /> : null}
      {status === 'pending' || status === 'frozen' ? <Warning size={14} weight="fill" /> : null}
      {children || statusLabel(status)}
    </span>
  )
}

export function Notice({ tone = 'info', icon: Icon = Info, children, className = '' }) {
  const tones = {
    info: 'bg-info-bg text-info border-info/20',
    success: 'bg-success-bg text-success border-success/20',
    warning: 'bg-warning-bg text-warning border-warning/20',
    danger: 'bg-danger-bg text-danger border-danger/20',
  }
  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 text-sm leading-7 ${tones[tone]} ${className}`}>
      <Icon size={20} weight="fill" className="mt-1 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export function Field({ label, suffix, hint, children, className = '' }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 text-sm font-semibold text-brown-700 ${className}`}>
      {label ? <span className="min-w-0">{label}</span> : null}
      {children}
      {hint ? <span className="text-xs font-normal leading-5 text-brown-500">{hint}</span> : null}
      {suffix ? <span className="text-xs font-normal leading-5 text-brown-500">{suffix}</span> : null}
    </div>
  )
}

export function Input({ className = '', ...props }) {
  return <input className={`${fieldBase} ${className}`} {...props} />
}

export function Select({ className = '', children, ...props }) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <select className={`${fieldBase} appearance-none pe-10`} {...props}>
        {children}
      </select>
      <CaretDown size={16} weight="bold" className="pointer-events-none absolute inset-y-0 end-3 my-auto text-brown-500" />
    </div>
  )
}

export function Card({ children, className = '' }) {
  return <section className={`card-surface p-5 sm:p-6 ${className}`}>{children}</section>
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold text-brown-900 sm:text-2xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-brown-500">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, note, tone = 'text-success', index = 0 }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: reduce ? 0 : index * 0.05 }}
      className="card-surface flex flex-col gap-2 p-5"
    >
      <span className="text-sm text-brown-500">{label}</span>
      <span className="num font-display text-3xl font-extrabold leading-tight text-burgundy-500 sm:text-4xl">{value}</span>
      <span className={`text-xs font-semibold ${tone}`}>{note}</span>
    </motion.div>
  )
}

export function ProgressBar({ value, max = 100, className = '' }) {
  const width = Math.min(100, Math.max(0, (Number(value) / Math.max(1, Number(max))) * 100))
  return (
    <div className={`h-2.5 overflow-hidden rounded-full bg-cream-border-200 ${className}`}>
      <div className="h-full rounded-full bg-gradient-to-l from-gold-500 to-gold-400 transition-[width] duration-500 ease-out" style={{ width: `${width}%` }} />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-cream-border-300 bg-paper px-6 py-10 text-center ${className}`}>
      {Icon ? <div className="grid size-14 place-items-center rounded-full bg-gold-50 text-gold-700"><Icon size={28} /></div> : null}
      <h3 className="font-display text-lg font-bold text-brown-900">{title}</h3>
      {description ? <p className="max-w-sm text-sm leading-7 text-brown-500">{description}</p> : null}
      {action}
    </div>
  )
}

export function Modal({ open, onClose, title, children, size = 'md' }) {
  if (!open) return null
  const widths = { md: 'max-w-lg', lg: 'max-w-3xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(26,16,11,.55)] p-3 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18 }}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className={`flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-lg bg-paper shadow-lg sm:rounded-lg ${widths[size]}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-cream-border-200 px-4 py-3 sm:px-6 sm:py-4">
          <h2 className="min-w-0 font-display text-lg font-bold text-brown-900 sm:text-xl">{title}</h2>
          <IconButton label="إغلاق" onClick={onClose} className="size-11">
            <X size={18} />
          </IconButton>
        </div>
        <div className="min-h-0 overflow-y-auto p-4 sm:p-6">{children}</div>
      </motion.div>
    </div>
  )
}

export function BottomSheet({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(26,16,11,.55)] backdrop-blur-sm" onMouseDown={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className="flex max-h-[88dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[28px] bg-cream-50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg sm:p-6"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full bg-cream-border-300" />
        <div className="mb-4 flex shrink-0 items-center justify-between gap-4">
          <h2 className="min-w-0 font-display text-lg font-bold text-brown-900 sm:text-xl">{title}</h2>
          <IconButton label="إغلاق" onClick={onClose} className="size-11">
            <X size={18} />
          </IconButton>
        </div>
        <div className="min-h-0 overflow-y-auto">{children}</div>
      </motion.div>
    </div>
  )
}

export function Toast({ message, tone = 'success', onDone }) {
  if (!message) return null
  const tones = {
    success: 'bg-success text-white',
    warning: 'bg-warning text-white',
    danger: 'bg-danger text-white',
    info: 'bg-burgundy-500 text-white',
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      role="status"
      aria-live="polite"
      className={`fixed inset-inline-0 top-4 z-[60] mx-auto flex w-fit max-w-[92vw] items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold shadow-lg ${tones[tone]}`}
      onAnimationComplete={() => {
        if (onDone && message) window.setTimeout(onDone, 3200)
      }}
    >
      {tone === 'success' ? <Check size={18} weight="bold" /> : <Info size={18} />}
      {message}
    </motion.div>
  )
}

export function BackLink({ to, children = 'رجوع' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-burgundy-500 hover:underline">
      <CaretLeft size={18} />
      {children}
    </Link>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="scrollbar-none flex gap-2 overflow-x-auto rounded-md bg-cream-50 p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`min-h-10 whitespace-nowrap rounded-sm px-4 py-2 text-sm font-semibold transition ${
            value === tab.id ? 'bg-burgundy-500 text-white shadow-sm' : 'text-brown-500 hover:bg-paper'
          }`}
        >
          {tab.label}
          {tab.count !== undefined ? <span className="num ms-2 opacity-70">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function Gauge({ value, green = 15, yellow = 25, label = 'نسبة إعادة الاستثمار الفعلية' }) {
  const pct = Math.min(100, Math.max(0, value * 100))
  const color = pct <= green ? '#1C7266' : pct <= yellow ? '#94600F' : '#9B1C1C'
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative grid size-40 place-items-center rounded-full" style={{ background: `conic-gradient(${color} 0 ${pct}%, #E9DACA ${pct}% 100%)` }}>
        <div className="grid size-32 place-items-center rounded-full bg-paper text-center shadow-sm">
          <div>
            <div className="num font-display text-3xl font-extrabold" style={{ color }}>{pct.toFixed(1)}%</div>
            <div className="text-xs text-brown-500">فعلي</div>
          </div>
        </div>
      </div>
      <p className="text-center text-sm text-brown-500">{label}</p>
      <div className="flex gap-3 text-xs">
        <span className="text-success">أخضر ≤ {green}%</span>
        <span className="text-warning">أصفر ≤ {yellow}%</span>
        <span className="text-danger">أحمر &gt; {yellow}%</span>
      </div>
    </div>
  )
}

export function Slider({ label, value, min, max, step = 1, suffix = '', onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm font-semibold text-brown-700">
        <span>{label}</span>
        <span className="num text-burgundy-500">{value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full" />
    </div>
  )
}

export function Table({ columns, rows, empty = 'لا توجد بيانات', rowClassName }) {
  if (!rows.length) return <EmptyState title={empty} />
  return (
    <div className="max-w-full min-w-0 overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm sm:min-w-[640px]">
        <thead>
          <tr className="border-b border-cream-border-200 text-right text-xs font-semibold text-brown-500">
            {columns.map((column) => <th key={column.key} className="px-3 py-3">{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || index} className={`border-b border-cream-border-200/70 transition hover:bg-gold-50/50 ${typeof rowClassName === 'function' ? rowClassName(row) : rowClassName || ''}`}>
              {columns.map((column) => <td key={column.key} className="px-3 py-3.5">{column.render ? column.render(row) : row[column.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
