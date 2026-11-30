const fs = require('fs');
const path = require('path');
const apiKeys = require('../../config/api-keys');

const DATA_DIR = path.join(__dirname, '../data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');

// Ensure data directory and file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BOOKINGS_FILE)) {
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify([]));
}

const teamHubService = require('./teamHubService');
const invoiceService = require('./invoiceService');
const pdfService = require('./pdfService');

// Providers
const MockProvider = require('./providers/MockProvider');
const DuffelProvider = require('./providers/DuffelProvider');
// const SabreProvider = require('./providers/SabreProvider'); // To be implemented later

// Get active provider based on DEMO_MODE and configuration
function getProvider() {
  if (apiKeys.DEMO_MODE) {
    return new MockProvider();
  }
  // Fallback to Duffel Provider if Sabre is not yet active
  return new DuffelProvider();
}

// In-memory automation state (simulating external services)
const systemState = {
  kanbanTasks: [
    { id: 1, title: 'Follow up with Aarav', status: 'In Progress' },
    { id: 2, title: 'Send quote to Priya', status: 'To Do' }
  ],
  teamHub: [
    { id: 1, message: 'System online.', time: new Date().toISOString() }
  ],
  scoreboard: {
    totalRevenue: 45000,
    bookingsCount: 32
  }
};

const getLocalBookings = () => {
  const data = fs.readFileSync(BOOKINGS_FILE, 'utf8');
  return JSON.parse(data);
};

const saveLocalBooking = (booking) => {
  const bookings = getLocalBookings();
  const index = bookings.findIndex(b => b.id === booking.id);
  if (index !== -1) {
    bookings[index] = { ...bookings[index], ...booking };
  } else {
    bookings.push(booking);
  }
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookings, null, 2));
};

const getBookingById = (id) => {
  const bookings = getLocalBookings();
  return bookings.find(b => b.id === id);
};

// Abstracted Booking Flow Orchestration
async function priceOffer(offerId) {
  const provider = getProvider();
  return await provider.priceOffer(offerId);
}

async function createBooking(offer, passengers) {
  const provider = getProvider();
  const bookingData = await provider.createBooking(offer, passengers);
  
  // Persist State in local JSON (simulating Supabase schema)
  saveLocalBooking({
    ...bookingData,
    agentId: 'agent_1',
    internalStatus: 'created'
  });

  return bookingData;
}

// Stub for Sabre BSP/ARC settlement
async function deductAgencyBalance(amount, currency) {
  console.log(`[Stub] Deducting agency balance: ${amount} ${currency}`);
  return true;
}

async function payBooking(bookingId, paymentDetails) {
  const provider = getProvider();
  const booking = await provider.addPayment(bookingId, paymentDetails);
  
  const existing = getBookingById(bookingId) || {};
  
  saveLocalBooking({
    ...existing,
    ...booking,
    internalStatus: 'paid'
  });

  return booking;
}

async function ticketBooking(bookingId) {
  const provider = getProvider();
  
  const existing = getBookingById(bookingId);
  if (!existing) throw new Error('Booking not found in local state');

  // Trigger Agency Settlement Stub
  await deductAgencyBalance(existing.offer.price, 'USD');

  // Issue Ticket via Provider
  const ticketedBooking = await provider.issueTicket(bookingId);

  // Finalize Local State
  const finalized = {
    ...existing,
    ...ticketedBooking,
    internalStatus: 'ticketed'
  };
  saveLocalBooking(finalized);

  // Trigger Automations (Legacy confirmBooking logic)
  const agentName = 'Local Agent';
  const customerName = existing.passengers?.[0]?.firstName + ' ' + existing.passengers?.[0]?.lastName;
  
  teamHubService.broadcastBooking({
    id: finalized.id,
    customerName,
    agentName,
    route: existing.offer.route,
    totalPrice: existing.offer.price
  }, agentName);
  
  invoiceService.createInvoice({
    id: finalized.id,
    customerName,
    route: existing.offer.route,
    totalPrice: existing.offer.price
  });

  systemState.kanbanTasks.push({ id: Date.now(), title: `Process PNR ${finalized.bookingRef} for ${customerName}`, status: 'Done' });
  systemState.teamHub.unshift({ 
    id: Date.now(), 
    message: `✈️ **${agentName}** just ticketed a booking for **${customerName}**! Route: ${existing.offer.route} | Revenue: $${existing.offer.price}`, 
    time: new Date().toISOString() 
  });
  
  systemState.scoreboard.totalRevenue += Number(existing.offer.price);
  systemState.scoreboard.bookingsCount += 1;

  // Generate Itinerary PDF
  try {
    await pdfService.generateItineraryPDF(finalized);
  } catch (err) {
    console.error('PDF Generation Failed:', err);
  }

  return finalized;
}

// Generic internal event bus for webhooks
async function handleProviderEvent(rawEvent) {
  const provider = getProvider();
  const normalizedEvent = await provider.handleWebhook(rawEvent);
  
  console.log('[Event Bus] Received normalized event:', normalizedEvent.type);
  // Future: Routing to socket/teamhub based on normalizedEvent
  return normalizedEvent;
}

// Legacy confirmBooking (kept for backward compatibility with old UI during migration if needed)
async function confirmBooking(payload) {
  return { success: false, error: 'Deprecated. Use the new abstraction flow.' };
}

function getSystemState() {
  return systemState;
}

module.exports = {
  getProvider,
  priceOffer,
  createBooking,
  payBooking,
  ticketBooking,
  handleProviderEvent,
  confirmBooking,
  getSystemState,
  getLocalBookings
};
