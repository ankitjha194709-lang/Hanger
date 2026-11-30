

import { useState } from 'react'
import { MessageSquareText, Mail, Phone, ArrowRight } from 'lucide-react'
import { leads, currency, timeAgo, airportCity, type Lead } from '../../lib/hanger'
import { TicketCard, StatusPill, MonoLabel, Button } from './ui'
import { cn } from '../../lib/utils'

const CHANNEL_ICON = {
  WhatsApp: MessageSquareText,
  Email: Mail,
  Call: Phone,
} as const

function initials(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
}

function LeadRow({ lead, active, onSelect }: { lead: Lead; active: boolean; onSelect: () => void }) {
  const Icon = CHANNEL_ICON[lead.channel]
  const [from, to] = lead.route.split(' - ')
  return (
    <TicketCard
      as="button"
      interactive
      onClick={onSelect}
      className={cn('w-full pl-5 pr-4 py-3.5 text-left', active && 'ring-1 ring-primary/40')}
    >
      <div className="flex items-center gap-3 sm:gap-4 overflow-hidden">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-medium text-foreground">
          {initials(lead.customerName)}
        </span>

        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-2 overflow-hidden flex-wrap sm:flex-nowrap">
            <span className="truncate text-sm font-medium text-foreground min-w-0 flex-shrink">{lead.customerName}</span>
            <span className="flex shrink-0 items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              <Icon className="size-3" strokeWidth={1.75} />
              {lead.channel}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{lead.message}</p>
        </div>

        <div className="hidden shrink-0 items-center gap-2 font-mono text-xs text-foreground xl:flex">
          <span className="tabular-nums">{from}</span>
          <ArrowRight className="size-3 text-muted-foreground" strokeWidth={2} />
          <span className="tabular-nums">{to}</span>
        </div>

        <div className="w-16 sm:w-24 shrink-0 text-right">
          <div className="font-mono text-sm tabular-nums text-foreground">{currency(lead.fare)}</div>
          <div className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            {timeAgo(lead.timestamp)}
          </div>
        </div>
      </div>
    </TicketCard>
  )
}

export function LeadsInbox({ onSelect }: { onSelect?: (l: Lead) => void }) {
  const [activeId, setActiveId] = useState(leads[0]?.customerId)
  const active = leads.find((l) => l.customerId === activeId) ?? leads[0]
  const [aFrom, aTo] = active.route.split(' - ')

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
      {/* list */}
      <div className="flex min-w-0 flex-col gap-2.5">
        {leads.slice(0, 7).map((lead) => (
          <LeadRow
            key={lead.customerId}
            lead={lead}
            active={lead.customerId === activeId}
            onSelect={() => {
              setActiveId(lead.customerId)
              onSelect?.(lead)
            }}
          />
        ))}
      </div>

      {/* detail preview */}
      <TicketCard className="flex flex-col gap-4 self-start pl-6 pr-5 py-5">
        <div>
          <MonoLabel>Selected lead</MonoLabel>
          <h3 className="mt-1.5 font-display text-lg font-semibold text-foreground">
            {active.customerName}
          </h3>
          <p className="text-xs text-muted-foreground">{active.homeCity} · {active.channel}</p>
        </div>

        <div className="rounded-md border border-border bg-background/60 p-3">
          <div className="flex items-center justify-between font-mono text-sm text-foreground">
            <span className="tabular-nums">{aFrom}</span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {airportCity(aFrom)} → {airportCity(aTo)}
            </span>
            <span className="tabular-nums">{aTo}</span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <StatusPill status={active.status} />
            <span className="font-mono text-lg tabular-nums text-foreground">
              {currency(active.fare)}
            </span>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-foreground/80" data-selectable>
          &ldquo;{active.message}&rdquo;
        </p>

        <div className="mt-auto flex gap-2">
          <Button variant="primary" className="flex-1">Send quote</Button>
          <Button variant="secondary">Open chat</Button>
        </div>
      </TicketCard>
    </div>
  )
}
