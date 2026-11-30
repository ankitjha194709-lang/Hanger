

import type { ReactNode } from 'react'
import { Signal } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * TerminalPanel — the phosphor-amber GDS world. Any surface wrapped in this
 * signals "you are now touching the live Sabre / Amadeus system".
 */
export function TerminalPanel({
  children,
  className,
  title = 'SABRE · GDS LIVE',
  connected = true,
}: {
  children: ReactNode
  className?: string
  title?: string
  connected?: boolean
}) {
  return (
    <div
      className={cn(
        'scanlines relative overflow-hidden rounded-md border',
        'font-mono text-terminal-foreground',
        className,
      )}
      style={{
        background: 'radial-gradient(120% 120% at 50% 0%, #161206 0%, #0d0d0d 60%)',
        borderColor: 'rgba(255,176,0,0.22)',
        boxShadow: 'inset 0 0 60px rgba(255,176,0,0.05), 0 1px 2px rgba(0,0,0,0.4)',
      }}
    >
      <div
        className="flex items-center justify-between border-b px-3.5 py-2"
        style={{ borderColor: 'var(--terminal-line)' }}
      >
        <span className="phosphor text-[11px] uppercase tracking-[0.2em]">{title}</span>
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em]">
          <Signal
            className={cn('size-3', connected ? 'text-terminal-foreground' : 'text-terminal-dim')}
          />
          <span className={connected ? 'phosphor' : 'text-terminal-dim'}>
            {connected ? 'connected' : 'offline'}
          </span>
        </span>
      </div>
      <div className="relative z-10 p-3.5">{children}</div>
    </div>
  )
}

export function TerminalLine({
  prompt = '›',
  children,
  dim = false,
}: {
  prompt?: string
  children: ReactNode
  dim?: boolean
}) {
  return (
    <div className={cn('flex gap-2 text-[13px] leading-relaxed', dim && 'text-terminal-dim')}>
      <span className="select-none opacity-60">{prompt}</span>
      <span className={cn('flex-1', !dim && 'phosphor')} data-selectable>
        {children}
      </span>
    </div>
  )
}

export function TerminalCursor() {
  return (
    <span
      className="ml-0.5 inline-block h-3.5 w-2 translate-y-0.5 animate-pulse bg-terminal-foreground"
      aria-hidden
    />
  )
}
