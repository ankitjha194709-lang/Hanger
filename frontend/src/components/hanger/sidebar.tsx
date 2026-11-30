

import { Link } from 'react-router-dom'
import { useLocation } from 'react-router-dom'
import {
  Gauge,
  Search,
  TerminalSquare,
  Users,
  Trophy,
  FileSignature,
  Receipt,
  PlaneTakeoff,
  Mail,
  Radio,
  Settings as SettingsIcon,
  LogOut,
  Globe,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useAuth } from '../../context/AuthContext'

const NAV = [
  { href: '/', label: 'Dashboard', icon: Gauge },
  { href: '/fare-search', label: 'Fare search', icon: Search },
  { href: '/sabre-terminal', label: 'Sabre terminal', icon: TerminalSquare, terminal: true },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/team-hub', label: 'Team hub', icon: Trophy },
  { href: '/feed', label: 'Feed', icon: Globe },
  { href: '/inbox', label: 'Inbox', icon: Mail },
  { href: '/desk-comms', label: 'Desk comms', icon: Radio },
  { href: '/quotations', label: 'Quotations', icon: FileSignature },
  { href: '/invoices', label: 'Invoices', icon: Receipt },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
]

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const pathname = location.pathname;

  return (
    <aside className="flex w-56 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      {/* wordmark */}
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-active text-primary-foreground">
          <PlaneTakeoff className="size-4" strokeWidth={2} />
        </span>
        <div className="leading-none">
          <div className="font-display text-lg font-semibold uppercase tracking-signage text-[#f4f2ec]">
            Hanger
          </div>
          <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-sidebar-muted">
            Ops control
          </div>
        </div>
      </div>

      <div
        className="mx-5 mb-2 h-px"
        style={{ background: 'var(--sidebar-border)' }}
        aria-hidden
      />

      {/* gate directory */}
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-2">
        {NAV.map((item) => {
          const active =
            item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors duration-150',
                active
                  ? 'bg-white/[0.05] text-[#f4f2ec]'
                  : 'text-sidebar-muted hover:bg-white/[0.03] hover:text-sidebar-foreground',
              )}
            >
              {active && (
                <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-sidebar-active" />
              )}
              <Icon
                className={cn(
                  'size-4 shrink-0',
                  item.terminal && active && 'text-terminal-foreground',
                )}
                strokeWidth={1.75}
              />
              <span className="tracking-tight">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* agent chip */}
      <div className="border-t border-white/[0.06] px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] font-mono text-xs text-[#f4f2ec]">
            {user?.name ? user.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : 'RD'}
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm text-[#f4f2ec]">{user?.name || 'Rahul Das'}</div>
            <div className="truncate font-mono text-[10px] uppercase tracking-wider text-sidebar-muted">
              {user?.role || 'Senior agent'}
            </div>
          </div>
        </div>
        <button 
          onClick={logout} 
          className="shrink-0 text-sidebar-muted hover:text-[#c8102e] transition-colors p-1 rounded hover:bg-white/[0.05]" 
          title="Log out"
        >
          <LogOut size={16} strokeWidth={2} />
        </button>
      </div>
    </aside>
  )
}
