import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Phone, Mail, MessageSquareText, Plane, MapPin, Search as SearchIcon, UserPlus } from 'lucide-react';
import { useVoip } from '../context/VoipContext';
import { useWorkflow } from '../context/WorkflowContext';
import { TicketCard, StatusPill, MonoLabel, SectionTitle, Button } from '../components/hanger/ui';
import { currency, fullDate, shortDate, timeAgo } from '../lib/hanger';
import AddCustomerModal from '../components/hanger/AddCustomerModal';
import EditCustomerModal from '../components/hanger/EditCustomerModal';

const channelIcon = {
  WhatsApp: MessageSquareText,
  Email: Mail,
  Call: Phone,
};

function ContactCell({ icon: Icon, label, value, onClick }) {
  return (
    <div className="flex items-center gap-3 bg-card px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors" onClick={onClick}>
      <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} />
      <div className="min-w-0">
        <MonoLabel className="text-[9px]">{label}</MonoLabel>
        <div className="truncate text-sm text-foreground">{value || 'N/A'}</div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <TicketCard className="p-4 pl-6">
      <MonoLabel>{label}</MonoLabel>
      <div className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground">
        {value}
      </div>
    </TicketCard>
  );
}

export default function Customers() {
  const navigate = useNavigate();
  const location = useLocation();
  const { startWorkflow } = useWorkflow();
  const searchParams = new URLSearchParams(location.search);
  const initialQuery = searchParams.get('q') || '';
  
  const { initiateCall } = useVoip();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  const [activeId, setActiveId] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
  }, [location.search]);

  useEffect(() => {
    fetch('http://localhost:5000/api/customers')
      .then(res => res.json())
      .then(data => {
        const fetched = Array.isArray(data) ? data : [];
        setCustomers(fetched);
        if (fetched.length > 0) setActiveId(fetched[0].id);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.home_city || '').toLowerCase().includes(q)
    );
  }, [query, customers]);

  const customer = customers.find((c) => c.id === activeId) || customers[0];

  const spend = customer?.totalSpent || 0;
  const bookings = customer?.bookings || [];
  const quotes = customer?.quotes || [];
  const timeline = customer?.conversations ? [...customer.conversations].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  ) : [];

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <video src="/loading.webm" autoPlay loop muted playsInline className="w-24 h-24 object-contain opacity-80" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 h-full flex flex-col">
      <header className="mb-5 shrink-0 flex items-end justify-between">
        <div>
          <MonoLabel>Directory</MonoLabel>
          <h1 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground">
            Customers
          </h1>
        </div>
        <Button variant="primary" onClick={() => setIsAddModalOpen(true)}>
          <span className="flex items-center gap-2">
            <UserPlus className="size-4" />
            Add customer
          </span>
        </Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-[340px_1fr]">
        {/* ---- master list ---- */}
        <div className="flex min-h-0 flex-col">
          <label className="relative mb-3 block shrink-0">
            <SearchIcon
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, city..."
              className="w-full rounded-md border border-border bg-card py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
          </label>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 custom-scrollbar">
            {filtered.map((c) => {
              const active = c.id === activeId;
              const initials = (c.name || ' ')
                .split(' ')
                .map((n) => n[0])
                .join('');
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-primary/40 bg-primary/[0.04]'
                      : 'border-border bg-card hover:bg-muted'
                  }`}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full font-mono text-xs ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {c.name}
                    </span>
                    <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <MapPin className="size-3" strokeWidth={1.75} />
                      {c.home_city || 'Unknown'}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-mono text-xs text-foreground">
                      {c.totalBookings || 0}
                    </span>
                    <MonoLabel className="text-[9px]">trips</MonoLabel>
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                No customers match that search.
              </div>
            )}
          </div>
        </div>

        {/* ---- detail ---- */}
        {customer && (
          <div className="min-h-0 space-y-5 overflow-y-auto pr-1 custom-scrollbar">
            {/* passport-style header */}
            <TicketCard className="overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-4 p-5 pl-7">
                <div className="flex items-center gap-4">
                  <span className="flex size-14 items-center justify-center rounded-md bg-[var(--sidebar)] font-mono text-lg text-[#f4f2ec]">
                    {(customer.name || ' ')
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                      {customer.name}
                    </h2>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3.5" strokeWidth={1.75} />
                        {customer.home_city}
                      </span>
                      <span>{customer.nationality || 'Australian'}</span>
                      <span className="font-mono text-xs">DOB {customer.dob ? shortDate(customer.dob) : 'N/A'}</span>
                    </p>
                  </div>
                </div>
                <div className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-right">
                  <MonoLabel>Passport</MonoLabel>
                  <div className="font-mono text-base tracking-widest text-foreground">
                    {customer.passport_number || 'UNKNOWN'}
                  </div>
                </div>
                
                <div className="w-full flex justify-end gap-2">
                  <Button variant="primary" onClick={() => {
                    startWorkflow({
                      notes: 'Manual Booking',
                      customerData: customer.name,
                      taskDetails: {
                        email: customer.email,
                        phone: customer.phone,
                        origin: 'SYD',
                        destination: 'DEL',
                        date: '2026-12-15',
                        adults: 1, children: 0, infants: 0
                      }
                    }, { name: customer.name, email: customer.email, phone: customer.phone });
                    navigate('/fare-search');
                  }} className="text-xs h-8">
                    <Plane className="size-3 mr-1" /> Start booking
                  </Button>
                  <Button variant="outline" onClick={() => setIsEditModalOpen(true)} className="text-xs h-8">
                    Edit Details
                  </Button>
                </div>
              </div>

              {/* contact strip */}
              <div className="grid grid-cols-1 gap-px border-t border-border bg-border sm:grid-cols-3">
                <ContactCell 
                  icon={Phone} 
                  label="Phone (Click to Call)" 
                  value={customer.phone} 
                  onClick={() => initiateCall(customer.id, customer.name, customer.phone)}
                />
                <ContactCell icon={MessageSquareText} label="WhatsApp" value={customer.whatsapp || customer.phone} onClick={() => navigate('/inbox', { state: { activeCustomer: customer.name } })} />
                <ContactCell icon={Mail} label="Email" value={customer.email} onClick={() => navigate('/inbox', { state: { activeCustomer: customer.name } })} />
              </div>
            </TicketCard>

            {/* mini metrics */}
            <div className="grid grid-cols-3 gap-3">
              <MiniStat label="Lifetime spend" value={currency(spend)} />
              <MiniStat label="Bookings" value={String(customer.totalBookings || 0)} />
              <MiniStat label="Customer since" value={customer.created_at ? shortDate(customer.created_at) : 'N/A'} />
            </div>

            {/* bookings */}
            <section>
              <SectionTitle className="mb-3" hint={`${bookings.length} total`}>
                Booking history
              </SectionTitle>
              <div className="space-y-2">
                {bookings.length > 0 ? bookings.map((b) => (
                  <TicketCard key={b.id} className="flex flex-wrap items-center gap-4 p-4 pl-6">
                    <Plane className="size-4 text-primary" strokeWidth={1.75} />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-base font-semibold tracking-wide text-foreground">
                        {b.route || 'Route'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Travel {b.travel_date ? fullDate(b.travel_date) : 'N/A'} · {b.passengers || 1} pax · {b.agent_name || 'Agent'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm text-foreground">{currency(b.price || 0)}</div>
                      <MonoLabel className="text-[9px]">PNR {b.pnr}</MonoLabel>
                    </div>
                  </TicketCard>
                )) : (
                  <div className="text-sm text-muted-foreground border border-border border-dashed rounded-md p-4 text-center">No bookings found</div>
                )}
              </div>
            </section>
          </div>
        )}
      </div>

      <AddCustomerModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(newCustomer) => {
          setCustomers(prev => [newCustomer, ...prev]);
          setActiveId(newCustomer.id);
        }}
      />

      <EditCustomerModal 
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        customer={customer}
        onSuccess={(updatedCustomer) => {
          setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? { ...c, ...updatedCustomer } : c));
        }}
      />
    </div>
  );
}
