

import { useEffect, useReducer, useRef, useState } from 'react'

const FLAP_CHARS = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$,.:%+-/'
const STEP_MS = 75

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

type FlapSize = 'sm' | 'md' | 'lg'

const SIZES: Record<FlapSize, { w: string; h: string; text: string }> = {
  sm: { w: 'w-5', h: 'h-8', text: 'text-lg' },
  md: { w: 'w-7', h: 'h-11', text: 'text-2xl' },
  lg: { w: 'w-9', h: 'h-14', text: 'text-4xl' },
}

/** A single mechanical split-flap tile that flips through intermediate glyphs. */
function Flap({ target, size, reduced }: { target: string; size: FlapSize; reduced: boolean }) {
  const idxOf = (c: string) => {
    const i = FLAP_CHARS.indexOf(c.toUpperCase())
    return i === -1 ? 0 : i
  }
  const [current, setCurrent] = useState(reduced ? target : ' ')
  const [prev, setPrev] = useState(' ')
  const [flipping, dispatchFlip] = useReducer((n: number) => n + 1, 0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (reduced) {
      setCurrent(target)
      return
    }
    const N = FLAP_CHARS.length
    let ci = idxOf(current)
    const ti = idxOf(target)
    if (ci === ti) return

    let steps = (ti - ci + N) % N
    // keep the ramp short and legible
    if (steps > 12) {
      ci = (ti - 10 + N) % N
      setPrev(current)
      setCurrent(FLAP_CHARS[ci])
      steps = 10
    }

    const tick = () => {
      const from = FLAP_CHARS[ci]
      ci = (ci + 1) % N
      setPrev(from)
      setCurrent(FLAP_CHARS[ci])
      dispatchFlip()
      if (ci !== ti) {
        timer.current = setTimeout(tick, STEP_MS)
      }
    }
    timer.current = setTimeout(tick, STEP_MS)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reduced])

  const s = SIZES[size]

  const Half = ({
    char,
    half,
    className = '',
    style,
  }: {
    char: string
    half: 'top' | 'bottom'
    className?: string
    style?: React.CSSProperties
  }) => (
    <div
      className={`absolute inset-x-0 overflow-hidden ${
        half === 'top' ? 'top-0 h-1/2 items-end' : 'bottom-0 h-1/2 items-start'
      } flex justify-center ${className}`}
      style={style}
      aria-hidden
    >
      <span
        className={`font-mono font-semibold leading-none ${s.text}`}
        style={{
          color: '#f4f2ec',
          transform: half === 'top' ? 'translateY(50%)' : 'translateY(-50%)',
        }}
      >
        {char}
      </span>
    </div>
  )

  return (
    <div
      className={`relative ${s.w} ${s.h} select-none rounded-[3px]`}
      style={{ perspective: '220px', backgroundColor: '#0f0e0c' }}
    >
      {/* static base */}
      <Half char={current} half="top" style={{ background: '#1c1a16' }} />
      <Half char={prev} half="bottom" style={{ background: '#131210' }} />

      {/* animated leaves — re-keyed each flip to restart the animation */}
      {!reduced && (
        <div key={flipping} className="pointer-events-none absolute inset-0">
          <Half
            char={prev}
            half="top"
            style={{
              background: '#1c1a16',
              transformOrigin: 'bottom',
              animation: `flip-down ${STEP_MS}ms ease-in forwards`,
              backfaceVisibility: 'hidden',
              zIndex: 20,
            }}
          />
          <Half
            char={current}
            half="bottom"
            style={{
              background: '#131210',
              transformOrigin: 'top',
              animation: `flip-up ${STEP_MS}ms ${STEP_MS}ms ease-out backwards`,
              backfaceVisibility: 'hidden',
              zIndex: 20,
            }}
          />
        </div>
      )}

      {/* center hinge line */}
      <div
        className="absolute inset-x-0 top-1/2 z-30 h-px -translate-y-px"
        style={{ background: 'rgba(0,0,0,0.55)' }}
      />
      {/* side seams */}
      <div className="absolute inset-y-0 left-0 z-30 w-px" style={{ background: 'rgba(0,0,0,0.4)' }} />
      <div className="absolute inset-y-0 right-0 z-30 w-px" style={{ background: 'rgba(0,0,0,0.4)' }} />
    </div>
  )
}

export function SplitFlap({
  value,
  size = 'md',
  minLength,
  className = '',
  label,
}: {
  value: string | number
  size?: FlapSize
  minLength?: number
  className?: string
  label?: string
}) {
  const reduced = usePrefersReducedMotion()
  let str = String(value)
  if (minLength && str.length < minLength) str = str.padStart(minLength, ' ')
  const chars = str.split('')

  return (
    <div
      className={`inline-flex gap-[3px] ${className}`}
      role="img"
      aria-label={label ?? String(value)}
    >
      {chars.map((c, i) => (
        <Flap key={i} target={c} size={size} reduced={reduced} />
      ))}
    </div>
  )
}
