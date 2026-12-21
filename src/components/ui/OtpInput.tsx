import { memo, useCallback, useEffect, useRef } from 'react'

type Props = {
  value: string[]
  onChange: (next: string[]) => void
}

function OtpInput({ value, onChange }: Props) {
  const refs = useRef<Array<HTMLInputElement | null>>([])

  const focusAt = useCallback((index: number) => {
    const target = refs.current[Math.max(0, Math.min(index, value.length - 1))]
    target?.focus()
    target?.select()
  }, [value.length])

  const fillFrom = useCallback((start: number, raw: string) => {
    const chars = raw.replace(/\D/g, '').slice(0, value.length - start).split('')
    if (!chars.length) return
    const next = [...value]
    chars.forEach((char, offset) => {
      next[start + offset] = char
    })
    onChange(next)
    focusAt(Math.min(start + chars.length, value.length - 1))
  }, [focusAt, onChange, value])

  useEffect(() => {
    focusAt(0)
  }, [focusAt])

  return (
    <div className="otp">
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(node) => { refs.current[index] = node }}
          value={digit}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1}`}
          onChange={(event) => {
            const raw = event.target.value.replace(/\D/g, '')
            if (!raw) {
              const next = [...value]
              next[index] = ''
              onChange(next)
              return
            }
            if (raw.length > 1) {
              fillFrom(index, raw)
              return
            }
            const next = [...value]
            next[index] = raw
            onChange(next)
            if (index < value.length - 1) focusAt(index + 1)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' || event.key === 'Delete') {
              event.preventDefault()
              const next = [...value]
              if (next[index]) {
                next[index] = ''
                onChange(next)
                if (event.key === 'Backspace' && index > 0) focusAt(index - 1)
                return
              }
              if (index > 0) {
                next[index - 1] = ''
                onChange(next)
                focusAt(index - 1)
              }
              return
            }
            if (event.key === 'ArrowLeft' && index > 0) {
              event.preventDefault()
              focusAt(index - 1)
            }
            if (event.key === 'ArrowRight' && index < value.length - 1) {
              event.preventDefault()
              focusAt(index + 1)
            }
          }}
          onPaste={(event) => {
            event.preventDefault()
            fillFrom(index, event.clipboardData.getData('text'))
          }}
          onFocus={(event) => event.currentTarget.select()}
        />
      ))}
    </div>
  )
}

export default memo(OtpInput)
