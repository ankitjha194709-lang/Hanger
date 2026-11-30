

import { useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState, useRef } from 'react'
import { Search, Bell, CheckCircle2, MessageSquare, Radio, ClipboardList } from 'lucide-react'
import { io } from 'socket.io-client'
import MyTasksPanel from '../MyTasksPanel'

const TITLES: Record<string, { title: string; sub: string }> = {
  '/': { title: 'Operations dashboard', sub: 'Live desk overview' },
  '/fare-search': { title: 'Fare search', sub: 'Compare and quote routes' },
  '/sabre': { title: 'Sabre terminal', sub: 'Direct GDS command line' },
  '/customers': { title: 'Customers', sub: 'Profiles, history and contact' },
  '/team': { title: 'Team hub', sub: 'Live agent scoreboard' },
  '/quotation': { title: 'Quotation generator', sub: 'Build and send fare quotes' },
  '/invoices': { title: 'Invoices', sub: 'Billing and payment status' },
  '/desk-comms': { title: 'Desk communications', sub: 'Priority directives and ops' },
}

function useClock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

export function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const now = useClock()
  
  const [notifications, setNotifications] = useState([
    { id: 3, type: 'comms', message: 'Desk Comms: Weather advisory for East Coast flights', read: false },
    { id: 1, type: 'task', message: 'Admin assigned a new task: Follow up with Smith', read: false },
    { id: 2, type: 'comms', message: 'New message in #general', read: false }
  ]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showMyTasks, setShowMyTasks] = useState(false);
  
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const socket = io('http://localhost:5000');
    socket.on('task_assigned', (data) => {
      setNotifications(prev => [{ id: Date.now(), type: 'task', message: data.message || 'Admin assigned a new task', read: false }, ...prev]);
    });
    socket.on('new_message', (data) => {
      setNotifications(prev => [{ id: Date.now(), type: 'message', message: `New message from ${data.sender}`, read: false }, ...prev]);
    });
    return () => socket.disconnect();
  }, []);

  const meta =
    TITLES[location.pathname] ??
    (location.pathname.startsWith('/customers') ? TITLES['/customers'] : TITLES['/'])

  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/customers?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <header className="relative z-50 flex h-16 shrink-0 items-center gap-4 border-b border-border bg-background/80 px-6 backdrop-blur">
      <div className="min-w-0">
        <h1 className="font-display text-xl font-semibold uppercase tracking-signage leading-none text-foreground">
          {meta.title}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">{meta.sub}</p>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <label className="hidden items-center gap-2 rounded-md border border-border bg-card px-3 py-2 md:flex">
          <Search className="size-4 text-muted-foreground" strokeWidth={1.75} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearch}
            placeholder="Search Customers"
            className="w-52 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘+K
          </kbd>
        </label>

        <div className="flex flex-col items-end leading-none">
          <span className="font-mono text-sm tabular-nums text-foreground">
            {now
              ? now.toLocaleTimeString('en-AU', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: false,
                })
              : '--:--:--'}
          </span>
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {now
              ? now.toLocaleDateString('en-AU', { weekday: 'short', day: '2-digit', month: 'short' })
              : 'SYD'}
          </span>
        </div>

        <div className="relative flex items-center">
          <button 
            onClick={() => setShowMyTasks(true)}
            className="relative ml-2 flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ClipboardList className="size-4" strokeWidth={1.75} />
          </button>

          <button 
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative ml-2 flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <Bell className="size-4" strokeWidth={1.75} />
            {unreadCount > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-primary animate-pulse" />}
          </button>
          
          {showDropdown && (
            <div className="absolute right-0 top-full mt-2 w-80 rounded-md border border-border bg-card shadow-lg overflow-hidden z-50">
              <div className="p-3 border-b border-border flex items-center justify-between bg-muted/50">
                <span className="font-semibold text-sm text-foreground">Notifications</span>
                <button onClick={() => setNotifications(n => n.map(x => ({...x, read: true})))} className="text-[10px] uppercase text-primary hover:underline">Mark all read</button>
              </div>
              <div className="max-h-80 overflow-y-auto custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">No notifications</div>
                ) : (
                  notifications.map(n => (
                    <div 
                      key={n.id} 
                      className={`p-3 border-b border-border flex items-start gap-3 cursor-pointer hover:bg-muted transition-colors ${!n.read ? 'bg-primary/5' : ''}`}
                      onClick={() => {
                        setNotifications(list => list.map(x => x.id === n.id ? {...x, read: true} : x));
                        if(n.type === 'message') navigate('/inbox');
                        if(n.type === 'comms') navigate('/desk-comms');
                        setShowDropdown(false);
                      }}
                    >
                      {n.type === 'task' ? <CheckCircle2 className="size-4 text-success mt-0.5 shrink-0" /> : 
                       n.type === 'comms' ? <Radio className="size-4 text-blue-500 mt-0.5 shrink-0" /> :
                       <MessageSquare className="size-4 text-primary mt-0.5 shrink-0" />}
                      <div className="flex-1 min-w-0 text-sm text-foreground">
                        <p>{n.message}</p>
                      </div>
                      {!n.read && <span className="size-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      {showMyTasks && <MyTasksPanel onClose={() => setShowMyTasks(false)} />}
    </header>
  )
}
