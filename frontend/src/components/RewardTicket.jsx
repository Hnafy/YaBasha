import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, Warning, X } from '@phosphor-icons/react'
import { FezIcon } from './StampCard.jsx'
import { formatDate, remainingDays } from '../lib/format.js'
import { Button } from './ui.jsx'

export function RewardTicket({ reward, product, compact = false, onOpen, onCopy, className = '' }) {
  if (!reward) return null
  const status = reward.status
  const daysLeft = remainingDays(reward.expiresAt)
  const muted = status !== 'active'
  const tone = daysLeft >= 3 ? 'bg-success' : daysLeft >= 1 ? 'bg-warning' : 'bg-danger'
  const code = reward.shortCode || ''
  const origin = typeof window !== 'undefined' ? window.location.origin : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      onCopy?.('اتنسخ الكود ✓')
    } catch {
      onCopy?.('انسخ الكود يدويًا')
    }
  }

  return (
    <article
      className={`primary-card relative overflow-hidden rounded-[28px] p-5 transition hover:brightness-105 sm:p-6 ${muted ? 'opacity-70 saturate-50' : ''} ${className}`}
      onClick={onOpen}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onKeyDown={onOpen ? (event) => event.key === 'Enter' && onOpen() : undefined}
    >
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-3xl font-extrabold text-gold-hi sm:text-4xl">{product?.name || reward.productName || 'جايزة'}</p>
          <p className="mt-1 text-sm text-cream-50/75">ببلاش · مكافأة الأختام</p>
        </div>
        {status === 'active' ? (
          <span className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-white ${tone}`}>
            {daysLeft > 0 ? `باقي ${daysLeft} يوم` : 'انتهت'}
          </span>
        ) : (
          <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-burgundy-950/80 px-3 text-xs font-bold text-cream-50">
            {status === 'redeemed' ? <Check size={14} weight="bold" /> : status === 'void' ? <X size={14} weight="bold" /> : <Warning size={14} weight="fill" />}
            {status === 'redeemed' ? 'اتسلّمت' : status === 'expired' ? 'انتهت' : 'ملغية'}
          </span>
        )}
      </div>

      {status === 'active' || !compact ? (
        <div className={`relative mx-auto mt-5 grid place-items-center rounded-lg bg-paper shadow-lg ring-4 ring-gold-400/70 ${compact ? 'size-40' : 'size-56 sm:size-60'}`}>
          <QRCodeSVG value={`${origin}/r/${code}`} size={compact ? 136 : 196} level="M" marginSize={0} fgColor="#2B0A11" bgColor="#FFFBF4" aria-label={`رمز QR للجايزة ${code}`} />
          <span className={`absolute grid place-items-center rounded-xl bg-burgundy-950 text-gold-hi shadow-md ${compact ? 'size-8' : 'size-11'}`}><FezIcon size={compact ? 20 : 26} /></span>
        </div>
      ) : null}

      <div className="relative mt-5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 gap-1 sm:gap-1.5" dir="ltr" aria-label={`كود الجايزة ${code}`}>
          {code.split('').map((char, index) => (
            <span key={`${char}-${index}`} className="grid size-7 place-items-center rounded-md border border-gold-400/35 bg-burgundy-950/75 font-mono text-sm font-bold text-gold-hi sm:size-9 sm:text-lg">
              {char}
            </span>
          ))}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={Copy}
          className="shrink-0 px-2 sm:px-3"
          onClick={(event) => {
            event.stopPropagation()
            copy()
          }}
        >
          <span className="hidden sm:inline">نسخ</span>
        </Button>
      </div>

      {!compact ? (
        <p className="relative mt-3 text-center text-sm text-cream-50/80">اكتب الكود أو وري الـ QR للكاشير</p>
      ) : null}

      {status === 'redeemed' ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="-rotate-12 rounded-md border-4 border-success px-6 py-2 font-display text-3xl font-extrabold text-success">اتسلّمت</span>
        </div>
      ) : null}

      {status === 'expired' ? (
        <p className="relative mt-3 text-center text-xs text-cream-50/70">انتهت في {formatDate(reward.expiresAt)}</p>
      ) : null}
    </article>
  )
}
