

import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { SplitFlap } from './split-flap'

type Metric = {
  key: string
  label: string
  value: string | number
  minLength?: number
  delta?: { dir: 'up' | 'down'; text: string }
}

function MetricCell({ m, last }: { m: Metric; last: boolean }) {
  return (
    <div
      className="relative flex flex-1 flex-col gap-3 px-6 py-5"
      style={!last ? { borderRight: '1px solid rgba(255,255,255,0.06)' } : undefined}
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8b8578]">
        {m.label}
      </span>
      <SplitFlap value={m.value} size="lg" minLength={m.minLength} label={`${m.label}: ${m.value}`} />
      {m.delta && (
        <span
          className="flex items-center gap-1.5 text-xs"
          style={{ color: m.delta.dir === 'up' ? '#7fae86' : '#e08a97' }}
        >
          {m.delta.dir === 'up' ? (
            <TrendingUp className="size-3.5" strokeWidth={2} />
          ) : (
            <TrendingDown className="size-3.5" strokeWidth={2} />
          )}
          {m.delta.text}
        </span>
      )}
    </div>
  )
}

export function MetricBoard({
  initialBookings,
  initialRevenue,
  initialLeads,
  winRate,
}: {
  initialBookings: number
  initialRevenue: number
  initialLeads: number
  winRate: number
}) {
  const [bookings, setBookings] = useState(initialBookings)
  const [revenue, setRevenue] = useState(initialRevenue)
  const [leads, setLeads] = useState(initialLeads)

  // live desk activity — periodically nudge values to trigger the flip
  useEffect(() => {
    const t = setInterval(() => {
      if (Math.random() > 0.45) setBookings((b) => b + 1)
      setRevenue((r) => r + Math.floor(900 + Math.random() * 2600))
      setLeads((l) => Math.max(3, l + (Math.random() > 0.5 ? 1 : -1)))
    }, 5200)
    return () => clearInterval(t)
  }, [])

  const revK = `${(revenue / 1000).toFixed(1)}K`

  const metrics: Metric[] = [
    { key: 'bookings', label: 'Bookings today', value: bookings, minLength: 2, delta: { dir: 'up', text: '+8% on yesterday' } },
    { key: 'revenue', label: 'Revenue today (AUD)', value: revK, delta: { dir: 'up', text: 'tracking to target' } },
    { key: 'leads', label: 'Active leads', value: leads, minLength: 2, delta: { dir: 'down', text: '3 awaiting reply' } },
    { key: 'win', label: 'Quote win rate', value: `${winRate}%`, delta: { dir: 'up', text: 'above 30d avg' } },
  ]

  return (
    <div
      className="flex overflow-hidden rounded-lg"
      style={{
        background: 'linear-gradient(180deg, #17140d 0%, #0f0e0c 100%)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05), 0 2px 6px rgba(28,27,26,0.15)',
      }}
    >
      {metrics.map((m, i) => (
        <MetricCell key={m.key} m={m} last={i === metrics.length - 1} />
      ))}
    </div>
  )
}
