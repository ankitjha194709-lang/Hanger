

import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

/* ----------------------------------------------------------------- */
/*  TicketCard — paper stock with a torn ticket-stub perforated edge  */
/* ----------------------------------------------------------------- */
export function TicketCard({
  children,
  className,
  as: Tag = 'div',
  interactive = false,
  ...rest
}: {
  children: ReactNode
  className?: string
  as?: React.ElementType
  interactive?: boolean
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cn(
        'group relative rounded-md border border-border bg-card text-card-foreground',
        'shadow-[0_1px_0_rgba(28,27,26,0.04),0_1px_2px_rgba(28,27,26,0.06)]',
        interactive &&
          'cursor-pointer transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_10px_rgba(28,27,26,0.10)]',
        className,
      )}
      {...rest}
    >
      {/* perforated stub edge on the left */}
      <span
        aria-hidden
        className="deckle-left pointer-events-none absolute inset-y-0 left-0 w-1.5 rounded-l-md bg-background"
      />
      {children}
    </Tag>
  )
}

/* ----------------------------------------------------------------- */
/*  Button — livery-red primary, quiet secondary, ghost               */
/* ----------------------------------------------------------------- */
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'terminal'
export function Button({
  children,
  variant = 'primary',
  className,
  icon,
  ...rest
}: {
  children: ReactNode
  variant?: BtnVariant
  icon?: ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const variants: Record<BtnVariant, string> = {
    primary:
      'bg-primary text-primary-foreground hover:bg-[#a50d26] active:translate-y-px border border-[#a50d26]',
    secondary:
      'bg-card text-foreground border border-border hover:bg-muted active:translate-y-px',
    ghost: 'text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent',
    terminal:
      'bg-transparent text-terminal-foreground border border-terminal-foreground/40 hover:bg-terminal-foreground/10 font-mono',
  }
  return (
    <button
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium leading-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}

/* ----------------------------------------------------------------- */
/*  Status pill                                                       */
/* ----------------------------------------------------------------- */
export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    Accepted: 'bg-success/12 text-success border-success/25',
    Confirmed: 'bg-success/12 text-success border-success/25',
    Rejected: 'bg-primary/10 text-primary border-primary/25',
    Pending: 'bg-muted text-muted-foreground border-border',
    Draft: 'bg-muted text-muted-foreground border-border',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide',
        map[status] ?? map.Pending,
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  )
}

/* ----------------------------------------------------------------- */
/*  Section heading — gate-signage styling                            */
/* ----------------------------------------------------------------- */
export function SectionTitle({
  children,
  hint,
  className,
}: {
  children: ReactNode
  hint?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-baseline justify-between gap-4', className)}>
      <h2 className="font-display text-sm font-semibold uppercase tracking-signage text-foreground">
        {children}
      </h2>
      {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </div>
  )
}

/* ----------------------------------------------------------------- */
/*  Small mono label / eyebrow                                        */
/* ----------------------------------------------------------------- */
export function MonoLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground',
        className,
      )}
    >
      {children}
    </span>
  )
}
