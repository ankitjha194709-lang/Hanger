import { mockCustomers, type Booking, type Quote } from './mock-data'

export const AIRPORTS: Record<string, { city: string; country: string }> = {
  SYD: { city: 'Sydney', country: 'Australia' },
  MEL: { city: 'Melbourne', country: 'Australia' },
  DEL: { city: 'Delhi', country: 'India' },
  BOM: { city: 'Mumbai', country: 'India' },
  BLR: { city: 'Bengaluru', country: 'India' },
  HYD: { city: 'Hyderabad', country: 'India' },
  CCU: { city: 'Kolkata', country: 'India' },
  MAA: { city: 'Chennai', country: 'India' },
  AMD: { city: 'Ahmedabad', country: 'India' },
  COK: { city: 'Kochi', country: 'India' },
  SIN: { city: 'Singapore', country: 'Singapore' },
}

export function airportCity(code: string) {
  return AIRPORTS[code]?.city ?? code
}

export function currency(n: number) {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 0,
  }).format(n)
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-AU', {
    day: '2-digit',
    month: 'short',
  })
}

export function fullDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-AU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86_400_000)
  if (days > 60) return `${Math.floor(days / 30)}mo ago`
  if (days > 0) return `${days}d ago`
  const hrs = Math.floor(diff / 3_600_000)
  if (hrs > 0) return `${hrs}h ago`
  return 'just now'
}

export type Lead = {
  customerId: string
  customerName: string
  homeCity: string
  route: string
  message: string
  channel: 'WhatsApp' | 'Email' | 'Call'
  agent: string
  timestamp: string
  fare: number
  status: 'Accepted' | 'Rejected' | 'Pending'
}

// Flatten the newest conversation per customer into an inbox of leads.
export const leads: Lead[] = mockCustomers
  .map((c) => {
    const conv = [...c.conversations].sort(
      (a, b) => +new Date(b.timestamp) - +new Date(a.timestamp),
    )[0]
    const quote = [...c.quotes].sort(
      (a, b) => +new Date(b.timestamp) - +new Date(a.timestamp),
    )[0]
    const booking = c.bookings[c.bookings.length - 1]
    return {
      customerId: c.id,
      customerName: c.name,
      homeCity: c.home_city,
      route: booking?.route ?? '—',
      message: conv?.message ?? 'New enquiry',
      channel: conv?.type ?? 'WhatsApp',
      agent: conv?.agent_name ?? quote?.agent_name ?? 'Unassigned',
      timestamp: conv?.timestamp ?? c.created_at,
      fare: quote?.fare ?? booking?.price ?? 0,
      status: quote?.status ?? 'Pending',
    } as Lead
  })
  .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))

