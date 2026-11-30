const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');
const INVOICES_FILE = path.join(DATA_DIR, 'invoices.json');

// Ensure file exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(INVOICES_FILE)) {
  fs.writeFileSync(INVOICES_FILE, JSON.stringify([]));
}

const getInvoices = () => {
  const data = fs.readFileSync(INVOICES_FILE, 'utf8');
  return JSON.parse(data);
};

const saveInvoices = (invoices) => {
  fs.writeFileSync(INVOICES_FILE, JSON.stringify(invoices, null, 2));
};

const generateInvoiceNumber = (invoices) => {
  // Format: PTA-2026-XXXX
  const year = 2026; // Hardcoded per prompt
  const count = invoices.length + 1;
  const sequence = count.toString().padStart(4, '0');
  return `PTA-${year}-${sequence}`;
};

const createInvoice = (booking) => {
  const invoices = getInvoices();
  const invoiceNumber = generateInvoiceNumber(invoices);
  
  // Basic tax calculation logic for the invoice (assuming total includes everything, 
  // we'll just derive a mock tax breakdown for the PDF display)
  const total = booking.totalPrice || 0;
  const taxRate = 0.18; // 18% mock tax
  const baseAmount = total / (1 + taxRate);
  const taxAmount = total - baseAmount;
  // Agency Margin roughly 10% for demo
  const marginAmount = total * 0.10;

  const newInvoice = {
    id: `INV-${Date.now()}`,
    invoiceNumber: invoiceNumber,
    bookingId: booking.id,
    pnr: booking.pnr,
    customerName: booking.customerName || 'Walk-in Customer',
    customerId: booking.customerId,
    agentName: booking.agentName,
    date: new Date().toISOString(),
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
    status: booking.paymentStatus === 'Paid' ? 'Paid' : 'Sent',
    breakdown: {
      route: booking.route || 'Custom Route',
      baseAmount: Math.round(baseAmount),
      taxes: Math.round(taxAmount),
      agencyMargin: Math.round(marginAmount),
      grandTotal: total
    }
  };

  invoices.push(newInvoice);
  saveInvoices(invoices);
  return newInvoice;
};

const updateInvoiceStatus = (invoiceId, status) => {
  const invoices = getInvoices();
  const invoiceIndex = invoices.findIndex(i => i.id === invoiceId);
  if (invoiceIndex > -1) {
    invoices[invoiceIndex].status = status;
    saveInvoices(invoices);
    return invoices[invoiceIndex];
  }
  throw new Error("Invoice not found");
};

module.exports = {
  getInvoices,
  createInvoice,
  updateInvoiceStatus
};
