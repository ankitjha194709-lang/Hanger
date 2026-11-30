import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Receipt, Download, FileText, Filter, CheckCircle2, AlertCircle, Clock, Search as SearchIcon, Plane } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { TicketCard, StatusPill, MonoLabel, Button } from '../components/hanger/ui';
import { currency } from '../lib/hanger';

const FILTERS = ['All', 'Sent', 'Paid', 'Overdue'];

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  
  // Hidden ref for PDF generation
  const pdfTemplateRef = useRef(null);
  const [activeInvoiceForPdf, setActiveInvoiceForPdf] = useState(null);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/invoices');
      const data = await res.json();
      setInvoices(Array.isArray(data) ? data : []);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      await fetch(`http://localhost:5000/api/invoices/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchInvoices();
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  const generatePDF = async (invoice) => {
    setActiveInvoiceForPdf(invoice);
    
    // Wait for state to update and React to render the hidden template
    setTimeout(async () => {
      if (!pdfTemplateRef.current) return;
      
      try {
        const canvas = await html2canvas(pdfTemplateRef.current, { scale: 2 });
        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'px',
          format: 'a4'
        });
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`Invoice_${invoice.invoiceNumber}.pdf`);
      } catch (err) {
        console.error("PDF Generation failed", err);
      }
      
      setActiveInvoiceForPdf(null);
    }, 100);
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter(inv => {
      const matchesSearch = inv.customerName.toLowerCase().includes(q) || 
                            inv.invoiceNumber.toLowerCase().includes(q);
      const matchesStatus = filter === 'All' || inv.status === filter;
      return matchesSearch && matchesStatus;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [invoices, query, filter]);

  const outstanding = invoices
    .filter((r) => r.status === 'Sent' || r.status === 'Overdue')
    .reduce((s, r) => s + (r.breakdown?.grandTotal || 0), 0);
  const settled = invoices
    .filter((r) => r.status === 'Paid')
    .reduce((s, r) => s + (r.breakdown?.grandTotal || 0), 0);
  const totalInvoiced = invoices.reduce((s, r) => s + (r.breakdown?.grandTotal || 0), 0);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <video src="/loading.webm" autoPlay loop muted playsInline className="w-24 h-24 object-contain opacity-80" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 space-y-6 h-full flex flex-col overflow-y-auto custom-scrollbar">
      <header className="flex flex-wrap items-end justify-between gap-4 shrink-0">
        <div>
          <MonoLabel>Billing</MonoLabel>
          <h1 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground">
            Invoices
          </h1>
        </div>
        <Button variant="secondary" icon={<Download className="size-4" strokeWidth={1.75} />} onClick={() => {}}>
          Export register
        </Button>
      </header>

      {/* summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 shrink-0">
        <SummaryCard label="Total invoiced" value={currency(totalInvoiced)} accent="ink" />
        <SummaryCard label="Settled" value={currency(settled)} accent="success" />
        <SummaryCard label="Outstanding" value={currency(outstanding)} accent="primary" />
      </div>

      {/* controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="inline-flex rounded-md border border-border bg-card p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <label className="relative">
          <SearchIcon
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice, customer..."
            className="w-64 rounded-md border border-border bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </label>
      </div>

      {/* register */}
      <TicketCard className="overflow-hidden p-0 flex-1 min-h-0 flex flex-col">
        <div className="overflow-auto custom-scrollbar flex-1">
          <table className="w-full min-w-[850px] border-collapse text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-border bg-muted/90 backdrop-blur text-left">
                <Th>Invoice</Th>
                <Th>Customer</Th>
                <Th>Route</Th>
                <Th>Date</Th>
                <Th>PNR</Th>
                <Th className="text-right">Amount</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-border/70 transition-colors last:border-0 hover:bg-muted/40 group"
                >
                  <Td className="font-mono text-xs text-foreground">{r.invoiceNumber}</Td>
                  <Td className="font-medium text-foreground">{r.customerName}</Td>
                  <Td>
                    <span className="flex items-center gap-1.5 text-foreground">
                      <Plane className="size-3.5 text-primary" strokeWidth={1.75} />
                      {r.breakdown?.route || 'Route'}
                    </span>
                  </Td>
                  <Td className="text-muted-foreground">{new Date(r.date).toLocaleDateString()}</Td>
                  <Td className="font-mono text-xs text-muted-foreground">{r.pnr}</Td>
                  <Td className="text-right font-mono text-foreground">{currency(r.breakdown?.grandTotal || 0)}</Td>
                  <Td>
                    <select
                      value={r.status}
                      onChange={(e) => updateStatus(r.id, e.target.value)}
                      className="bg-transparent border-none text-[10px] uppercase font-bold text-foreground cursor-pointer outline-none hover:bg-muted rounded px-1"
                    >
                      <option value="Sent" className="text-foreground bg-card">Sent</option>
                      <option value="Paid" className="text-foreground bg-card">Paid</option>
                      <option value="Overdue" className="text-foreground bg-card">Overdue</option>
                    </select>
                  </Td>
                  <Td className="text-right">
                    <button 
                      onClick={() => generatePDF(r)}
                      className="text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted px-2 py-1.5 rounded-md flex items-center justify-end gap-1.5 transition-colors ml-auto text-xs font-semibold"
                    >
                      <Download size={14} /> PDF
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-muted-foreground">
              No invoices match this view. Clear the search or switch filters to see the full register.
            </div>
          )}
        </div>
      </TicketCard>

      {/* Hidden PDF Template */}
      {activeInvoiceForPdf && (
        <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
          <div ref={pdfTemplateRef} className="bg-white text-black p-12 w-[800px] min-h-[1000px] font-sans">
            <div className="flex justify-between items-start border-b-2 border-gray-200 pb-8 mb-8">
              <div className="w-48 h-24 border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center rounded-lg">
                <span className="text-gray-400 text-sm text-center font-semibold">Placeholder Logo<br/><span className="text-xs font-medium">(Replace with agency logo in Settings)</span></span>
              </div>
              <div className="text-right">
                <h1 className="text-4xl font-black text-gray-800 mb-2">INVOICE</h1>
                <p className="text-gray-600 font-bold text-lg">#{activeInvoiceForPdf.invoiceNumber}</p>
              </div>
            </div>

            <div className="flex justify-between mb-12">
              <div>
                <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Billed To</h3>
                <p className="text-xl font-bold text-gray-800 mb-1">{activeInvoiceForPdf.customerName}</p>
                <p className="text-gray-600 text-sm font-medium">Booking PNR: {activeInvoiceForPdf.pnr}</p>
              </div>
              <div className="text-right">
                <div className="mb-3">
                  <span className="text-gray-500 text-xs font-bold uppercase tracking-wider mr-4">Date Issued:</span>
                  <span className="font-bold text-gray-800">{new Date(activeInvoiceForPdf.date).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-gray-500 text-xs font-bold uppercase tracking-wider mr-4">Date Due:</span>
                  <span className="font-bold text-gray-800">{new Date(activeInvoiceForPdf.dueDate).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <table className="w-full mb-12 text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-800 text-xs font-bold uppercase tracking-wider text-gray-600">
                  <th className="py-3">Description</th>
                  <th className="py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                <tr>
                  <td className="py-4">
                    <div className="font-bold text-lg text-gray-800 mb-1">Flight Booking</div>
                    <div className="text-gray-600 text-sm font-medium">{activeInvoiceForPdf.breakdown.route}</div>
                  </td>
                  <td className="py-4 text-right font-bold text-lg text-gray-800">${activeInvoiceForPdf.breakdown.baseAmount.toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="py-4">
                    <div className="font-bold text-gray-800">Taxes & Fees</div>
                  </td>
                  <td className="py-4 text-right font-bold text-gray-800">${activeInvoiceForPdf.breakdown.taxes.toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="py-4">
                    <div className="font-bold text-gray-800">Service Fee (Margin)</div>
                  </td>
                  <td className="py-4 text-right font-bold text-gray-800">${activeInvoiceForPdf.breakdown.agencyMargin.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>

            <div className="flex justify-end mb-16">
              <div className="w-64">
                <div className="flex justify-between py-4 border-t-2 border-gray-800">
                  <span className="font-bold text-xl text-gray-800 uppercase">Total Due</span>
                  <span className="font-bold text-2xl text-blue-600">${activeInvoiceForPdf.breakdown.grandTotal.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-8">
              <h4 className="font-bold text-gray-800 mb-2 uppercase tracking-wider text-sm">Payment Terms</h4>
              <p className="text-gray-600 text-sm font-medium leading-relaxed">Please pay within 7 days of receiving this invoice. Late payments may be subject to a 1.5% monthly fee. Thank you for booking with us!</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, accent }) {
  const accentColor = {
    ink: 'text-foreground',
    success: 'text-success',
    primary: 'text-primary',
  }[accent] || 'text-foreground';
  return (
    <TicketCard className="p-5 pl-7">
      <MonoLabel>{label}</MonoLabel>
      <div className={`mt-1.5 font-display text-2xl font-semibold tracking-tight ${accentColor}`}>
        {value}
      </div>
    </TicketCard>
  );
}

function Th({ children, className }) {
  return (
    <th
      className={`px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className }) {
  return <td className={`px-4 py-3.5 ${className}`}>{children}</td>;
}
