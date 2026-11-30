import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, Send, FileText, User, Plus, Trash2, Calculator, Sparkles, Plane, Minus } from 'lucide-react';
import { jsPDF } from 'jspdf';
import * as htmlToImage from 'html-to-image';
import { TicketCard, Button, MonoLabel, SectionTitle } from '../components/hanger/ui';
import { currency, airportCity } from '../lib/hanger';
import { useWorkflow } from '../context/WorkflowContext';

function Field({ label, children }) {
  return (
    <label className="block">
      <MonoLabel className="mb-1.5 block">{label}</MonoLabel>
      {children}
    </label>
  );
}

function MoneyInput({ value, onChange }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground">
        $
      </span>
      <input
        type="number"
        value={value}
        min={0}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full rounded-md border border-border bg-card py-2.5 pl-7 pr-3 font-mono text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
      />
    </div>
  );
}

function RouteEnd({ code, align = 'left' }) {
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <div className="font-display text-3xl font-semibold tracking-signage text-foreground">
        {code}
      </div>
      <div className="text-xs text-muted-foreground">{airportCity(code) || code}</div>
    </div>
  );
}

function PreviewMeta({ label, value }) {
  return (
    <div>
      <MonoLabel className="text-[9px]">{label}</MonoLabel>
      <div className="truncate text-sm text-foreground">{value}</div>
    </div>
  );
}

function LineItem({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono text-foreground">{currency(value)}</span>
    </div>
  );
}

export default function Quotations() {
  const location = useLocation();
  const { activeCustomer, activeTask } = useWorkflow();
  const importedFare = location.state?.fare;
  const importedPassengers = location.state?.passengers;
  const paxCount = importedPassengers ? importedPassengers.adults + importedPassengers.children + importedPassengers.infantsOwnSeat : 2;

  const quoteRef = useRef(null);
  
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  
  // Flight Details
  const originDefault = importedFare && importedFare.route ? importedFare.route.split(' - ')[0] : 'SYD';
  const destDefault = importedFare && importedFare.route ? importedFare.route.split(' - ')[1] : 'DEL';
  const [origin, setOrigin] = useState(originDefault);
  const [dest, setDest] = useState(destDefault);
  const [date, setDate] = useState(activeTask?.taskDetails?.date || '2026-12-15');
  const [airline, setAirline] = useState(importedFare ? importedFare.airline : 'Singapore Airlines');
  
  // Ancillaries & Notes
  const [aiNotes, setAiNotes] = useState('Fetching travel tips...');
  
  // Passengers
  const [passengers, setPassengers] = useState(paxCount);
  
  // Margin Calculator
  const [baseFare, setBaseFare] = useState(importedFare ? Number(importedFare.baseFare) : 800);
  const [taxes, setTaxes] = useState(importedFare ? Number(importedFare.tax) : 150);
  const [markup, setMarkup] = useState(50);
  
  const totalPerPax = Number(baseFare) + Number(taxes) + Number(markup);
  const grandTotal = totalPerPax * passengers;

  const [toast, setToast] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/customers');
        const data = await res.json();
        let loadedCustomers = Array.isArray(data) ? data : [];
        
        if (activeCustomer) {
          // Find matching customer by name or email
          const match = loadedCustomers.find(c => 
            c.name?.toLowerCase() === activeCustomer.name?.toLowerCase() || 
            (c.email && c.email?.toLowerCase() === activeCustomer.email?.toLowerCase())
          );
          if (match) {
            setSelectedCustomerId(match.id);
          } else {
            const tempId = 'temp_' + Date.now();
            loadedCustomers = [{ id: tempId, name: activeCustomer.name, email: activeCustomer.email, location: 'Workflow Customer' }, ...loadedCustomers];
            setSelectedCustomerId(tempId);
          }
        } else if (loadedCustomers.length > 0) {
          setSelectedCustomerId(loadedCustomers[0].id);
        }
        setCustomers(loadedCustomers);
      } catch (err) {
        console.error("Failed to load customers", err);
      }
    };
    fetchCustomers();
  }, [activeCustomer]);

  useEffect(() => {
    // Fetch AI Notes when route changes
    const fetchAiNotes = async () => {
      try {
        setAiNotes('Analyzing route for travel tips...');
        const res = await fetch('http://localhost:5000/api/quotations/ai-notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ route: `${origin} - ${dest}` })
        });
        const data = await res.json();
        if (data.success) {
          setAiNotes(data.notes);
        }
      } catch (err) {
        setAiNotes('Failed to load travel tips.');
      }
    };
    if (origin && dest) fetchAiNotes();
  }, [origin, dest]);

  const downloadPDF = async () => {
    setIsGeneratingPdf(true);
    try {
      const element = quoteRef.current;
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      const imgData = await htmlToImage.toPng(element, { 
        backgroundColor: '#1C1B1A', // Using ink color as fallback background if any transparency
        pixelRatio: 2,
        width: width,
        height: height,
        style: {
          width: `${width}px`,
          height: `${height}px`,
          margin: '0',
          transform: 'none'
        }
      });
      const PdfClass = typeof jsPDF === 'function' ? jsPDF : jsPDF.default;
      const pdf = new PdfClass('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (height * pdfWidth) / width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Quotation_${selectedCustomerId}_${Date.now()}.pdf`);
      showToast("PDF downloaded successfully!");
    } catch (err) {
      console.error("PDF generation failed", err);
      showToast("Error generating PDF: " + (err.message || String(err)));
    }
    setIsGeneratingPdf(false);
  };

  const sendQuotation = async () => {
    const selectedCustomer = customers.find(c => c.id == selectedCustomerId);
    try {
      await fetch('http://localhost:5000/api/quotations/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: selectedCustomer,
          quotationData: { route: `${origin} - ${dest}`, date, grandTotal }
        })
      });
      showToast(`Demo mode — message not sent. In live mode this would send via WhatsApp Business API to ${selectedCustomer?.phone}`);
    } catch (err) {
      showToast("Failed to send quotation.");
    }
  };

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 5000);
  };

  const customerName = customers.find(c => c.id == selectedCustomerId)?.name || 'Guest';

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 space-y-6 h-full flex flex-col overflow-y-auto custom-scrollbar">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 shrink-0">
        <div>
          <MonoLabel>New quote</MonoLabel>
          <h1 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground">
            Quotation generator
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Build a fare quote and send it straight to the customer.
          </p>
        </div>
      </header>

      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-card border border-primary/20 text-foreground px-4 py-3 rounded-md shadow-lg flex items-center gap-3">
          <Sparkles size={16} className="text-primary" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px] pb-10">
        
        {/* ---- form ---- */}
        <div className="space-y-5">
          <TicketCard className="p-5 pl-7">
            <SectionTitle className="mb-4">Trip details</SectionTitle>

            <Field label="Customer">
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full appearance-none rounded-md border border-border bg-card py-2.5 pl-9 pr-3 text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.home_city || 'N/A'}
                    </option>
                  ))}
                </select>
              </div>
            </Field>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <Field label="From">
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                  className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm font-mono uppercase text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
                  maxLength={3}
                />
              </Field>
              <Field label="To">
                <input
                  type="text"
                  value={dest}
                  onChange={(e) => setDest(e.target.value.toUpperCase())}
                  className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm font-mono uppercase text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
                  maxLength={3}
                />
              </Field>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <Field label="Airline">
                <input
                  type="text"
                  value={airline}
                  onChange={(e) => setAirline(e.target.value)}
                  className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </Field>
              <Field label="Travel date">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm font-mono text-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </Field>
            </div>

            <div className="mt-4">
              <Field label="Passengers">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setPassengers(p => Math.max(1, p - 1))} className="flex size-9 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-muted transition-colors">
                      <Minus className="size-4" strokeWidth={2} />
                    </button>
                    <span className="w-8 text-center font-mono text-lg text-foreground">{passengers}</span>
                    <button type="button" onClick={() => setPassengers(p => Math.min(9, p + 1))} className="flex size-9 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-muted transition-colors">
                      <Plus className="size-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </Field>
            </div>
          </TicketCard>

          <TicketCard className="p-5 pl-7">
            <SectionTitle className="mb-4">Fare breakdown (per passenger)</SectionTitle>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Base fare">
                <MoneyInput value={baseFare} onChange={setBaseFare} />
              </Field>
              <Field label="Taxes">
                <MoneyInput value={taxes} onChange={setTaxes} />
              </Field>
              <Field label="Service fee">
                <MoneyInput value={markup} onChange={setMarkup} />
              </Field>
            </div>
          </TicketCard>

          {/* AI Notes Section (From Old System) */}
          <TicketCard className="p-5 pl-7 bg-primary/[0.03] border-primary/20">
            <SectionTitle className="mb-3 flex items-center gap-2 text-primary">
              <Sparkles size={16} /> Agent Travel Notes
            </SectionTitle>
            <p className="text-muted-foreground text-sm leading-relaxed">{aiNotes}</p>
          </TicketCard>

        </div>

        {/* ---- live boarding-pass preview ---- */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          <div className="flex items-center justify-between mb-2">
            <MonoLabel>Live preview</MonoLabel>
            <button 
              onClick={downloadPDF}
              disabled={isGeneratingPdf}
              className="text-xs font-mono uppercase tracking-wider text-primary hover:text-primary/80 transition-colors"
            >
              {isGeneratingPdf ? 'Generating...' : 'Download PDF'}
            </button>
          </div>
          
          <div ref={quoteRef} className="bg-background">
            <TicketCard className="overflow-hidden bg-card">
              {/* stub header */}
              <div className="flex items-center justify-between bg-ink px-5 py-3 pl-7 text-[#f4f2ec]">
                <span className="font-display text-sm font-semibold uppercase tracking-signage">
                  Fare quote
                </span>
                <Plane className="size-4" strokeWidth={1.75} />
              </div>

              <div className="space-y-5 p-5 pl-7">
                {/* route */}
                <div className="flex items-center justify-between">
                  <RouteEnd code={origin} />
                  <div className="flex flex-1 items-center px-2 text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    <Plane className="mx-1 size-4 rotate-90 text-primary" strokeWidth={1.75} />
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <RouteEnd code={dest} align="right" />
                </div>

                <div className="grid grid-cols-2 gap-3 border-y border-dashed border-border py-3">
                  <PreviewMeta label="Passenger" value={customerName} />
                  <PreviewMeta label="Airline" value={airline} />
                  <PreviewMeta label="Travel date" value={date} />
                  <PreviewMeta label="Seats" value={`${passengers} pax`} />
                </div>

                {/* totals */}
                <div className="space-y-1.5 text-sm">
                  <LineItem label={`Base fare × ${passengers}`} value={baseFare * passengers} />
                  <LineItem label={`Taxes × ${passengers}`} value={taxes * passengers} />
                  <LineItem label={`Service fee × ${passengers}`} value={markup * passengers} />
                </div>

                <div className="flex items-end justify-between border-t border-border pt-3 pb-2">
                  <MonoLabel>Total (AUD)</MonoLabel>
                  <span className="font-display text-2xl font-semibold tracking-tight text-primary">
                    {currency(grandTotal)}
                  </span>
                </div>
              </div>
            </TicketCard>
          </div>
          
          <div className="mt-4 flex gap-2">
            <Button variant="primary" icon={<Send className="size-4" strokeWidth={1.75} />} className="flex-1" onClick={sendQuotation}>
              Send quote
            </Button>
            <Button variant="secondary" onClick={() => showToast('Quote saved to drafts!')}>Save draft</Button>
          </div>

        </div>
      </div>
    </div>
  );
}
