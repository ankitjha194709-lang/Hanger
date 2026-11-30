import React, { useState, useEffect } from 'react';
import { CreditCard, Hash, CheckCircle, LayoutDashboard, MessageSquare, Send, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TicketCard, Button, MonoLabel, SectionTitle, StatusPill } from '../components/hanger/ui';

export default function Bookings() {
  const { user } = useAuth();
  
  // Form State
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [pnr, setPnr] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [paymentRef, setPaymentRef] = useState('');
  const [route, setRoute] = useState('SYD - DEL');
  const [grandTotal, setGrandTotal] = useState(1100);

  // UI State
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  
  // Live Monitor State
  const [systemState, setSystemState] = useState({ kanbanTasks: [], teamHub: [], scoreboard: { totalRevenue: 0, bookingsCount: 0 } });
  const [isPolling, setIsPolling] = useState(true);

  useEffect(() => {
    // Fetch mock customers
    const fetchCustomers = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/customers');
        const data = await res.json();
        setCustomers(Array.isArray(data) ? data : []);
        if (Array.isArray(data) && data.length > 0) setSelectedCustomerId(data[0].id);
      } catch (err) {
        console.error("Failed to load customers", err);
      }
    };
    fetchCustomers();
  }, []);

  // Poll system state for the Live Automation Monitor
  useEffect(() => {
    let interval;
    if (isPolling) {
      const fetchState = async () => {
        try {
          const res = await fetch('http://localhost:5000/api/system/state');
          const data = await res.json();
          if (res.ok && !data.error) {
            setSystemState(data);
          }
        } catch (err) {
          console.error("Failed to fetch system state");
        }
      };
      fetchState();
      interval = setInterval(fetchState, 2000);
    }
    return () => clearInterval(interval);
  }, [isPolling]);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const selectedCustomer = customers.find(c => c.id == selectedCustomerId);

    try {
      const res = await fetch('http://localhost:5000/api/bookings/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: selectedCustomer,
          agentName: user?.name,
          pnr,
          paymentDetails: { status: paymentStatus, method: paymentMethod, ref: paymentRef },
          quoteDetails: { route, grandTotal }
        })
      });
      const data = await res.json();
      
      if (data.success) {
        showToast(data.emailStatus);
        setPnr('');
        setPaymentRef('');
      } else {
        showToast("Error confirming booking.");
      }
    } catch (err) {
      showToast("Network error.");
    }
    setLoading(false);
  };

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 6000);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 space-y-6 h-full flex flex-col overflow-y-auto custom-scrollbar">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 shrink-0">
        <div>
          <MonoLabel>Fulfillment</MonoLabel>
          <h1 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground">
            Booking Confirmation
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Finalize payments, generate PNRs, and trigger downstream automations.
          </p>
        </div>
      </header>

      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-card border border-primary/20 text-foreground px-4 py-3 rounded-md shadow-lg flex items-center gap-3">
          <Sparkles size={16} className="text-primary" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start pb-10">
        
        {/* LEFT PANEL: Booking Form */}
        <div className="w-full lg:w-[450px] flex-shrink-0">
          <TicketCard className="p-5 pl-7">
            <SectionTitle className="mb-6">Finalize Details</SectionTitle>
            
            <form onSubmit={handleConfirm} className="space-y-6">
              
              {/* Context */}
              <div className="bg-primary/5 rounded-md p-4 border border-border space-y-4">
                <div>
                  <MonoLabel className="mb-1.5 block">Customer Profile</MonoLabel>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
                    <select 
                      value={selectedCustomerId} 
                      onChange={e => setSelectedCustomerId(e.target.value)}
                      className="w-full appearance-none rounded-md border border-border bg-card py-2.5 pl-9 pr-3 text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
                    >
                      {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <MonoLabel className="mb-1.5 block">Route</MonoLabel>
                    <input type="text" value={route} onChange={e=>setRoute(e.target.value)} className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"/>
                  </div>
                  <div>
                    <MonoLabel className="mb-1.5 block">Grand Total</MonoLabel>
                    <input type="number" value={grandTotal} onChange={e=>setGrandTotal(e.target.value)} className="w-full rounded-md border border-primary/30 bg-card px-3 py-2.5 text-primary font-bold text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-ring/40"/>
                  </div>
                </div>
              </div>

              {/* PNR & Payment */}
              <div className="space-y-4">
                <div>
                  <MonoLabel className="mb-1.5 block">GDS PNR</MonoLabel>
                  <div className="relative">
                    <Hash className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
                    <input type="text" value={pnr} onChange={e=>setPnr(e.target.value)} required placeholder="e.g. XJ9T2P" className="w-full rounded-md border border-border bg-card py-2.5 pl-9 pr-3 font-mono uppercase tracking-widest text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"/>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <MonoLabel className="mb-1.5 block">Payment Status</MonoLabel>
                    <select value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value)} className="w-full appearance-none rounded-md border border-border bg-card py-2.5 px-3 text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40">
                      <option value="Paid">Paid in Full</option>
                      <option value="Deposit">Deposit Received</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                  <div>
                    <MonoLabel className="mb-1.5 block">Payment Method</MonoLabel>
                    <select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)} className="w-full appearance-none rounded-md border border-border bg-card py-2.5 px-3 text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40">
                      <option value="Credit Card">Credit Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                </div>

                <div>
                  <MonoLabel className="mb-1.5 block">Payment Reference ID</MonoLabel>
                  <div className="relative">
                    <CreditCard className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
                    <input type="text" value={paymentRef} onChange={e=>setPaymentRef(e.target.value)} placeholder="Txn ID or Receipt No." className="w-full rounded-md border border-border bg-card py-2.5 pl-9 pr-3 text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"/>
                  </div>
                </div>
              </div>

              <Button type="submit" disabled={loading} variant="primary" className="w-full" icon={<Send className="size-4" strokeWidth={1.75} />}>
                {loading ? 'Processing...' : 'Confirm Booking & Trigger Automations'}
              </Button>
              <p className="text-center text-xs text-muted-foreground leading-relaxed">
                This will update the customer profile, move tasks on the Kanban board, post to Team Hub, and send an e-ticket email.
              </p>
            </form>
          </TicketCard>
        </div>

        {/* RIGHT PANEL: Live Automation Monitor */}
        <div className="flex-1 w-full flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-display text-lg font-semibold tracking-signage text-foreground flex items-center gap-2">
              <LayoutDashboard size={18} className="text-primary"/> Live Automation Monitor
            </h3>
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-success"></span>
              Live Polling
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Scoreboard Widget */}
            <TicketCard className="p-5 pl-7">
              <MonoLabel className="mb-4">Agency Scoreboard</MonoLabel>
              <div className="space-y-4">
                <div>
                  <p className="text-muted-foreground text-xs font-semibold mb-1">Total Revenue</p>
                  <p className="font-display text-3xl font-bold tracking-tight text-foreground">${systemState.scoreboard.totalRevenue.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs font-semibold mb-1">Total Bookings</p>
                  <p className="font-display text-xl font-bold tracking-tight text-foreground">{systemState.scoreboard.bookingsCount}</p>
                </div>
              </div>
            </TicketCard>

            {/* Kanban Widget */}
            <TicketCard className="p-5 pl-7 flex flex-col">
              <MonoLabel className="mb-4">Kanban Board (Recent)</MonoLabel>
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-2 max-h-[160px]">
                {systemState.kanbanTasks.slice().reverse().map(task => (
                  <div key={task.id} className="bg-muted border border-border p-3 rounded-md flex justify-between items-center">
                    <p className="text-xs text-foreground font-medium truncate pr-4">{task.title}</p>
                    <StatusPill status={task.status === 'Done' ? 'Confirmed' : task.status === 'In Progress' ? 'Pending' : 'Overdue'} />
                  </div>
                ))}
              </div>
            </TicketCard>
          </div>

          {/* Team Hub Widget */}
          <TicketCard className="p-5 pl-7 flex-1 flex flex-col min-h-[250px]">
            <MonoLabel className="mb-4 flex items-center gap-2">
              <MessageSquare size={14} /> #bookings Channel Feed
            </MonoLabel>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
              {systemState.teamHub.map(msg => (
                <div key={msg.id} className="bg-muted border border-border rounded-md p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-bold text-primary uppercase">System Bot</span>
                    <span className="text-[10px] text-muted-foreground font-semibold">{new Date(msg.time).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs text-foreground leading-relaxed">
                    {/* Render basic markdown bold */}
                    {msg.message.split('**').map((text, i) => i % 2 === 1 ? <strong key={i} className="text-foreground font-bold">{text}</strong> : text)}
                  </p>
                </div>
              ))}
            </div>
          </TicketCard>

        </div>
      </div>
    </div>
  );
}
