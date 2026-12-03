import { useRef } from 'react'

const defaultNormalize = (raw) => String(raw ?? '')

/**
 * A row of single-character boxes for any OTP / short code.
 * Pasting anywhere fills the boxes character by character, and typing,
 * backspace, arrow keys and mobile OTP autofill all move focus naturally.
 */
export function OtpInput({
  value = [],
  onChange,
  onComplete,
  length = 6,
  normalize = defaultNormalize,
  disabled = false,
  className = '',
  inputClassName = '',
  ariaLabel = 'خانة',
  autoFocus = false,
}) {
  const refs = useRef([])
  const digits = Array.from({ length }, (_, index) => String(value[index] ?? ''))

  const clean = (raw) => String(normalize(raw) ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '')

  const commit = (next) => {
    onChange?.(next)
    if (next.every(Boolean)) onComplete?.(next.join(''))
  }

  const fillFrom = (start, raw) => {
    const chars = clean(raw).slice(0, length - start).split('')
    if (!chars.length) return
    const next = [...digits]
    chars.forEach((char, offset) => { next[start + offset] = char })
    commit(next)
    refs.current[Math.min(start + chars.length, length - 1)]?.focus()
  }

  const handleChange = (index, raw) => {
    const chars = clean(raw)
    if (!chars) {
      const next = [...digits]
      next[index] = ''
      onChange?.(next)
      return
    }
    if (chars.length > 1) {
      fillFrom(index, chars)
      return
    }
    const next = [...digits]
    next[index] = chars
    commit(next)
    if (index < length - 1) refs.current[index + 1]?.focus()
  }

  return (
    <div className={`flex gap-2 ${className}`} dir="ltr">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => { refs.current[index] = element }}
          value={digit}
          disabled={disabled}
          onChange={(event) => handleChange(index, event.target.value)}
          onPaste={(event) => {
            event.preventDefault()
            fillFrom(0, event.clipboardData?.getData('text') || '')
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace') {
              if (digit) {
                const next = [...digits]
                next[index] = ''
                onChange?.(next)
              } else if (index > 0) {
                const next = [...digits]
                next[index - 1] = ''
                onChange?.(next)
                refs.current[index - 1]?.focus()
              }
              event.preventDefault()
            } else if (event.key === 'ArrowLeft' && index > 0) {
              event.preventDefault()
              refs.current[index - 1]?.focus()
            } else if (event.key === 'ArrowRight' && index < length - 1) {
              event.preventDefault()
              refs.current[index + 1]?.focus()
            }
          }}
          onFocus={(event) => event.target.select()}
          maxLength={1}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="one-time-code"
          autoFocus={autoFocus && index === 0}
          aria-label={`${ariaLabel} ${index + 1}`}
          className={inputClassName}
        />
      ))}
    </div>
  )
}
