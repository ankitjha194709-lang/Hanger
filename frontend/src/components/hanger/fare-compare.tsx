

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TerminalSquare, RotateCcw } from 'lucide-react'
import { TicketCard, SectionTitle, MonoLabel, Button, StatusPill } from './ui'
import { TerminalPanel, TerminalLine, TerminalCursor } from './terminal-panel'
import { airportCity, currency } from '../../lib/hanger'

type Fare = { airline: string; code: string; fare: number; stops: string; dur: string }

const DEFAULT_FARES: Fare[] = [
  { airline: 'Singapore Airlines', code: 'SQ', fare: 2450, stops: '1 stop · SIN', dur: '15h 20m' },
  { airline: 'Qantas', code: 'QF', fare: 2610, stops: 'Direct', dur: '13h 05m' },
  { airline: 'Air India', code: 'AI', fare: 2180, stops: '1 stop · DEL', dur: '17h 40m' },
  { airline: 'Malaysia Airlines', code: 'MH', fare: 2020, stops: '1 stop · KUL', dur: '18h 10m' },
]

export function FareCompare({
  from = 'SYD',
  to = 'DEL',
}: {
  from?: string
  to?: string
}) {
  const navigate = useNavigate()
  const [live, setLive] = useState(false)
  const cheapest = Math.min(...DEFAULT_FARES.map((f) => f.fare))

  return (
    <TicketCard className="flex h-full flex-col pl-6 pr-5 py-5">
      <div className="flex items-start justify-between">
        <div>
          <SectionTitle>Fare comparison</SectionTitle>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {from} → {to} · {airportCity(from)} to {airportCity(to)}
          </p>
        </div>
        <Button
          variant={live ? 'secondary' : 'terminal'}
          icon={live ? <RotateCcw className="size-4" /> : <TerminalSquare className="size-4" />}
          onClick={() => setLive((v) => !v)}
        >
          {live ? 'Back to summary' : 'Pull live fares'}
        </Button>
      </div>

      <div className="mt-4 flex-1">
        {!live ? (
          <div className="flex flex-col gap-2.5">
            {DEFAULT_FARES.map((f) => {
              const best = f.fare === cheapest
              return (
                <div
                  key={f.code}
                  onClick={() => navigate('/fare-search', { state: { loadFare: f } })}
                  className="flex items-center gap-3 rounded-md border border-border bg-background/50 px-3.5 py-3 cursor-pointer hover:bg-muted/80 transition-colors"
                >
                  <span className="flex size-9 items-center justify-center rounded bg-foreground font-mono text-xs font-semibold text-background">
                    {f.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-foreground">{f.airline}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {f.stops} · {f.dur}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm tabular-nums text-foreground">
                      {currency(f.fare)}
                    </div>
                    {best && (
                      <span className="text-[10px] font-medium uppercase tracking-wider text-success">
                        best fare
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <TerminalPanel title="SABRE · FARE QUOTE" className="h-full">
            <div className="flex flex-col gap-1.5">
              <TerminalLine prompt="»">
                FQ{from}{to}/14JUL-QF
              </TerminalLine>
              <TerminalLine prompt=" " dim>
                RETRIEVING LIVE AVAILABILITY…
              </TerminalLine>
              <div className="my-2 h-px" style={{ background: 'var(--terminal-line)' }} />
              {DEFAULT_FARES.map((f, i) => (
                <div
                  key={f.code}
                  onClick={() => navigate('/fare-search', { state: { loadFare: f } })}
                  className="grid grid-cols-[2rem_1fr_auto] items-center gap-2 text-[13px] cursor-pointer hover:bg-muted/30 px-1 py-0.5 rounded transition-colors"
                >
                  <span className="phosphor tabular-nums opacity-70">{String(i + 1).padStart(2, '0')}</span>
                  <span className="phosphor">
                    {f.code} {f.airline.toUpperCase()}
                  </span>
                  <span className="phosphor tabular-nums">AUD {f.fare.toLocaleString()}</span>
                </div>
              ))}
              <div className="my-2 h-px" style={{ background: 'var(--terminal-line)' }} />
              <TerminalLine prompt="»">
                SELL 1Y1
                <TerminalCursor />
              </TerminalLine>
            </div>
          </TerminalPanel>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
        <StatusPill status={live ? 'Confirmed' : 'Draft'} />
        <Button variant="primary">Add to quote</Button>
      </div>
    </TicketCard>
  )
}
