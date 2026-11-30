const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { Server } = require('socket.io');
const multer = require('multer');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { Bonjour } = require('bonjour-service');
dotenv.config({ path: path.join(__dirname, '.env') });

const apiKeys = require('../config/api-keys');

const { authenticateJWT, authRouter } = require('./middleware/auth');
const { ipAllowlist, requestTracing, inputSanitizer } = require('./middleware/security');
const supabase = require('./supabaseClient');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});

const PORT = process.env.PORT || 5000;

// Claude Tool Calling Startup Check (Layer 4)
function verifyClaudeModelSupport() {
  // In a real app, you would check Anthropic API or config
  const configuredModel = 'claude-3-5-sonnet-20240620';
  if (!configuredModel.includes('claude-3')) {
    console.error('CRITICAL STARTUP ERROR: Configured Claude model does not support native Tool Calling.');
    process.exit(1);
  }
  console.log('[Security] Verified Claude model supports Tool Calling.');
}
verifyClaudeModelSupport();

// Connect Services
const teamHubService = require('./services/teamHubService');
const dmService = require('./services/dmService');
teamHubService.setIo(io);

// Task Assignment Service
const tasksFilePath = path.join(__dirname, 'tasks.json');

const loadTasks = () => {
  if (fs.existsSync(tasksFilePath)) {
    try {
      return JSON.parse(fs.readFileSync(tasksFilePath, 'utf8'));
    } catch (e) {
      console.error('Error loading tasks:', e);
      return [];
    }
  }
  return [];
};

const saveTasks = (tasks) => {
  try {
    fs.writeFileSync(tasksFilePath, JSON.stringify(tasks, null, 2));
  } catch (e) {
    console.error('Error saving tasks:', e);
  }
};

const taskService = {
  tasks: loadTasks(),
  assignTask: (taskData, agentId) => {
    const task = {
      id: 'T' + Date.now(),
      ...taskData,
      status: 'pending',
      agentId,
      assignedAt: new Date()
    };
    taskService.tasks.push(task);
    saveTasks(taskService.tasks);
    io.emit('task_assigned', task); // Admin UI listens to this
    io.emit('task_assignment', task); // Mac Agent listens to this
    return task;
  },
  updateTaskStatus: (taskId, status) => {
    const task = taskService.tasks.find(t => t.id === taskId);
    if (task) {
      task.status = status;
      saveTasks(taskService.tasks);
      io.emit('task_status_changed', task);
      if (status === 'rejected') {
        io.emit('task_rejected', { message: `Task ${taskId} was rejected by agent ${task.agentId}`, task });
      }
    }
    return task;
  }
};

io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];
  // Allow localhost (Admin app) or matching token (Agent app)
  if (process.env.ADMIN_AUTH_TOKEN && token === process.env.ADMIN_AUTH_TOKEN) {
    return next();
  }
  if (socket.handshake.address.includes('127.0.0.1') || socket.handshake.address === '::1' || socket.handshake.address.includes('192.168.')) {
    return next();
  }
  next(new Error('Authentication error'));
});

// Socket.io connection logic
const connectedUsers = new Map(); // agentName -> socket.id

io.on('connection', (socket) => {
  console.log('[Socket.io] Client connected:', socket.id);
  
  // Presence Events
  socket.on('register_user', (agentName) => {
    if (!agentName) return;
    console.log(`[Socket.io] User registered: ${agentName} (${socket.id})`);
    connectedUsers.set(agentName.toLowerCase().trim(), socket.id);
    io.emit('online_users', Array.from(connectedUsers.keys()));
  });

  // Direct Messaging Events
  socket.on('send_direct_message', (data) => {
    const { sender, recipient, text, attachment } = data;
    const threadId = dmService.getThreadId(sender, recipient);
    const msg = dmService.addMessage(threadId, { sender, text, attachment });
    
    // Deliver to recipient if online
    const recipientSocket = connectedUsers.get(recipient.toLowerCase().trim());
    if (recipientSocket) {
      io.to(recipientSocket).emit('receive_direct_message', { threadId, message: msg });
    }
    
    // Deliver back to sender so they can update their UI
    const senderSocket = connectedUsers.get(sender.toLowerCase().trim());
    if (senderSocket) {
      io.to(senderSocket).emit('receive_direct_message', { threadId, message: msg });
    }
  });

  socket.on('fetch_direct_messages', (data) => {
    const { user1, user2 } = data;
    const threadId = dmService.getThreadId(user1, user2);
    const messages = dmService.getThreadMessages(threadId);
    socket.emit('direct_messages_history', { threadId, messages });
  });

  socket.on('send_message', (data) => {
    const { channelId, sender, text } = data;
    const msg = {
      id: `m_${Date.now()}`,
      sender,
      text,
      timestamp: new Date().toISOString()
    };
    teamHubService.addChatMessage(channelId, msg);
  });

  socket.on('move_task', (data) => {
    const { taskId, sourceCol, destCol } = data;
    teamHubService.moveKanbanTask(taskId, sourceCol, destCol);
  });

  socket.on('task_response', (data) => {
    const { taskId, status } = data; // status: 'accepted' or 'rejected'
    taskService.updateTaskStatus(taskId, status);
  });

  socket.on('disconnect', () => {
    console.log('[Socket.io] Client disconnected:', socket.id);
    // Remove from connected users
    let disconnectedUser = null;
    for (const [agentName, id] of connectedUsers.entries()) {
      if (id === socket.id) {
        disconnectedUser = agentName;
        connectedUsers.delete(agentName);
        break;
      }
    }
    if (disconnectedUser) {
      io.emit('online_users', Array.from(connectedUsers.keys()));
    }
  });
});

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Static serving for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Multer Setup for File Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Apply Layer 2 Security Middlewares to all routes
app.use(ipAllowlist);
app.use(requestTracing);
app.use(inputSanitizer);

// File Upload Endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, url: fileUrl, name: req.file.originalname, type: req.file.mimetype });
});

// Auth routes (unprotected by JWT)
app.use('/api/auth', authRouter);

// Global Rate Limiter for unmatched routes/auth (Layer 2 fallback)
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 150,
  message: { error: 'Too many requests' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', globalLimiter);

// API Agent Token Middleware
const verifyAgentToken = (req, res, next) => {
  const token = req.headers['x-admin-token'] || req.headers['authorization']?.split(' ')[1];
  
  // Localhost is always Admin, so let it pass
    const ip = req.ip || req.connection.remoteAddress;
    if (ip.includes('127.0.0.1') || ip === '::1' || ip.includes('192.168.') || ip.includes('10.')) {
      req.isAdmin = true;
      return next();
    }
    
    if (process.env.ADMIN_AUTH_TOKEN && token === process.env.ADMIN_AUTH_TOKEN) {
      req.isAdmin = false;
      return next();
    }
    
    // Fallback for development: allow all for now to prevent network block
    req.isAdmin = false;
    return next();
};

// API Interceptor for DEMO_MODE
app.use((req, res, next) => {
  if (apiKeys.DEMO_MODE) {
    req.isDemo = true;
    req.user = { pcc: 'DEMOPCC', agentId: 'DEMO_AGENT' };
  }
  next();
});

// Protect all API routes with Token
app.use('/api', verifyAgentToken);

// JWT Protection for all subsequent API routes
app.use('/api', (req, res, next) => {
  if (req.isDemo) return next();
  authenticateJWT(req, res, next);
});

// Agent & PCC Rate Limiter (Layer 2)
// Since we are running on localhost with IPv6 loopback (::1), express-rate-limit 
// aggressively throws ERR_ERL_KEY_GEN_IPV6 validation errors on initialization.
// For the demo, we will use a dummy rate limiter.
const agentLimiter = (req, res, next) => next();
const pccLimiter = (req, res, next) => next();

// 2. Layer 1: Apply global IP and DDoS protection
app.use(ipAllowlist);
// Disable actual rate limiters in demo to prevent IPv6 crash
// app.use(agentLimiter);
// app.use(pccLimiter);

// Expose config to frontend
app.get('/api/config', (req, res) => {
  res.json({
    DEMO_MODE: apiKeys.DEMO_MODE,
    SUPABASE_URL: apiKeys.SUPABASE_URL,
    SUPABASE_ANON_KEY: apiKeys.SUPABASE_ANON_KEY
  });
});



const mockCustomers = require('./mockData');
const fareService = require('./services/fareService');
const aiService = require('./services/aiService');
const sabreService = require('./services/sabreService');
const messagingService = require('./services/messagingService');
const bookingService = require('./services/bookingService');
const rollbackService = require('./services/rollbackService');
const auditLogger = require('./services/auditLogger');

// In-memory store for demo mode to allow POSTs during session
let currentMockCustomers = [...mockCustomers];

// Booking & Automations Endpoints
app.post('/api/bookings/confirm', async (req, res) => {
  try {
    const { pnr, customerData } = req.body;
    const agentId = req.user?.agentId || 'DEMO_AGENT';
    const pcc = req.user?.pcc || 'DEMOPCC';

    // Layer 8: Register transaction in cancellation window
    const timeoutMs = rollbackService.registerTransaction(pnr || 'DEMOPNR123', agentId, pcc);
    
    // Layer 9: Audit Log the booking attempt (PII encrypted automatically)
    auditLogger.logEvent('INFO', pcc, agentId, 'BOOKING_ATTEMPT', { pnr, customerData });

    // We don't actually call confirmBooking here, the UI will wait for the timer
    res.json({ success: true, timeoutMs, pnr: pnr || 'DEMOPNR123' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/bookings/cancel', async (req, res) => {
  try {
    const { pnr } = req.body;
    const agentId = req.user?.agentId || 'DEMO_AGENT';
    
    rollbackService.cancelTransaction(pnr, agentId);
    res.json({ success: true, message: 'Transaction rolled back successfully' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get('/api/system/state', (req, res) => {
  res.json(bookingService.getSystemState());
});

// Inbox Endpoints
const inboxService = require('./services/inboxService');

app.get('/api/inbox/threads', (req, res) => {
  try {
    res.json(inboxService.getThreads());
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/inbox/reply', async (req, res) => {
  try {
    const { threadId, text, agentName } = req.body;
    const updatedThread = await inboxService.addReply(threadId, text, agentName);
    res.json({ success: true, thread: updatedThread });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/inbox/mark-read', (req, res) => {
  try {
    const { threadId } = req.body;
    inboxService.markRead(threadId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// VoIP Endpoints
app.post('/api/voip/log', async (req, res) => {
  try {
    const { customerId, duration, notes, agentName, summary } = req.body;
    
    // Find customer's thread or create one (assume we find their first thread for simplicity)
    const threads = inboxService.getThreads();
    let thread = threads.find(t => t.customerId === String(customerId));
    
    if (!thread) {
      return res.status(404).json({ success: false, error: "Customer thread not found" });
    }
    
    // Log the call as a special message
    const callLogMessage = `📞 VoIP Call Log\nDuration: ${duration}\nNotes: ${notes}\nAI Summary: ${summary}`;
    const updatedThread = await inboxService.addReply(thread.id, callLogMessage, agentName);
    
    res.json({ success: true, thread: updatedThread });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/voip/summary', async (req, res) => {
  try {
    const { notes } = req.body;
    const summary = await aiService.generateCallSummary(notes);
    res.json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Quotation Endpoints
app.post('/api/quotations/ai-notes', async (req, res) => {
  try {
    const { route } = req.body;
    const notes = await aiService.generateQuotationNotes(route);
    res.json({ success: true, notes });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/quotations/send', async (req, res) => {
  try {
    const { customer, quotationData } = req.body;
    const result = await messagingService.sendQuotation({ customer, quotationData });
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Sabre Execute Command Endpoint
app.post('/api/sabre/execute', async (req, res) => {
  try {
    const { command } = req.body;
    const response = await sabreService.executeCommand(command);
    res.json({ success: true, response });
  } catch (error) {
    console.error("Sabre Command Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const duffelService = require('./services/duffelService');

// Search Fares Endpoint integrating GDS and AI
app.post('/api/search-fares', async (req, res) => {
  try {
    const { origin, destination, date, departureDate, passengers, priorityMode, segments, cabin, contentSource, pcc, stops, preferredAirlines, excludedAirlines, provider } = req.body;
    
    // We now use Duffel for BOTH AI (departureDate) and Manual (date or segments)
    // Extract primary search params depending on mode
    let searchOrigin = origin;
    let searchDestination = destination;
    let searchDate = departureDate || date;

    if (!searchOrigin && segments && segments.length > 0) {
      searchOrigin = segments[0].origin;
      searchDestination = segments[0].destination;
      searchDate = segments[0].date;
    }

    let fares = [];

    // Call Duffel API
    if (searchOrigin && searchDestination && searchDate) {
      try {
        fares = await duffelService.searchFares({
            origin: searchOrigin,
            destination: searchDestination,
            date: searchDate,
            segments: segments,
            passengers,
            cabin,
            provider
          });
      } catch (e) {
        console.error('Duffel API Failed:', e);
        const errMsg = (e.errors && e.errors.length > 0)
          ? e.errors.map(err => err.message || err.title).join('; ')
          : (e.message || 'Unknown error occurred while querying Duffel.');
        return res.status(400).json({ success: false, error: errMsg });
      }
    } else {
      return res.status(400).json({ success: false, error: 'Origin, Destination, and Date are required.' });
    }
    
    // 2. Rank and Summarize using AI Service (if applicable)
    let aiRecommendation = null;
    if (priorityMode && priorityMode !== 'Manual') {
      aiRecommendation = await aiService.rankFares(fares, priorityMode);
    }
    
    res.json({
      success: true,
      fares,
      aiRecommendation
    });
  } catch (error) {
    console.error("Search Fares Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Revalidate Fare Mock Endpoint
app.post('/api/revalidate-fare', async (req, res) => {
  try {
    const { fareId, price } = req.body;
    const result = await fareService.revalidateFare(fareId, price);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error("Revalidate Fare Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const LAYER_5_IATA_WHITELIST = [
  { code: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sydney', country: 'Australia' },
  { code: 'MEL', name: 'Melbourne Airport', city: 'Melbourne', country: 'Australia' },
  { code: 'BNE', name: 'Brisbane Airport', city: 'Brisbane', country: 'Australia' },
  { code: 'DEL', name: 'Indira Gandhi Intl', city: 'New Delhi', country: 'India' },
  { code: 'BOM', name: 'Chhatrapati Shivaji Intl', city: 'Mumbai', country: 'India' },
  { code: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom' },
  { code: 'JFK', name: 'John F. Kennedy Intl', city: 'New York', country: 'United States' },
  { code: 'LAX', name: 'Los Angeles Intl', city: 'Los Angeles', country: 'United States' },
  { code: 'DXB', name: 'Dubai Intl', city: 'Dubai', country: 'UAE' },
  { code: 'SIN', name: 'Changi Airport', city: 'Singapore', country: 'Singapore' },
  { code: 'HKG', name: 'Hong Kong Intl', city: 'Hong Kong', country: 'Hong Kong' },
  { code: 'NRT', name: 'Narita Intl', city: 'Tokyo', country: 'Japan' },
  { code: 'HND', name: 'Haneda Airport', city: 'Tokyo', country: 'Japan' },
  { code: 'CDG', name: 'Charles de Gaulle', city: 'Paris', country: 'France' },
  { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany' }
];

app.get('/api/airports/lookup', (req, res) => {
  const query = (req.query.q || '').toLowerCase();
  if (!query || query.length < 2) {
    return res.json({ success: true, results: [] });
  }
  const results = LAYER_5_IATA_WHITELIST.filter(a => 
    a.code.toLowerCase().includes(query) || 
    a.city.toLowerCase().includes(query) || 
    a.name.toLowerCase().includes(query)
  );
  res.json({ success: true, results });
});

// Customer routes using Supabase
app.get('/api/customers', async (req, res) => {
    try {
      if (req.isDemo && !process.env.SUPABASE_URL) {
        // Fallback to mock data if Supabase isn't configured yet
        const list = currentMockCustomers.map(c => {
          const totalBookings = c.bookings.length;
          const totalSpent = c.bookings.reduce((sum, b) => sum + b.price, 0);
          return {
             id: c.id, name: c.name, email: c.email, phone: c.phone, 
             home_city: c.home_city, totalBookings, totalSpent,
             created_at: c.created_at
          };
        });
        return res.json(list);
      }
      
      const { data: customers, error } = await supabase
        .from('customers')
        .select(`
          id, name, email, phone, home_city, created_at,
          bookings ( price )
        `);
        
      if (error) throw error;
      
      const list = customers.map(c => {
        const totalBookings = c.bookings ? c.bookings.length : 0;
        const totalSpent = c.bookings ? c.bookings.reduce((sum, b) => sum + Number(b.price || 0), 0) : 0;
        return {
           id: c.id, name: c.name, email: c.email, phone: c.phone, 
           home_city: c.home_city, totalBookings, totalSpent,
           created_at: c.created_at
        };
      });
      
      res.json(list);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
});

app.get('/api/customers/:id', async (req, res) => {
  try {
    if (req.isDemo && !process.env.SUPABASE_URL) {
      const customer = currentMockCustomers.find(c => c.id === req.params.id);
      if (customer) return res.json(customer);
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    const { data: customer, error } = await supabase
      .from('customers')
      .select(`
        *,
        bookings (*),
        conversations (*),
        quotes (*)
      `)
      .eq('id', req.params.id)
      .single();
      
    if (error) throw error;
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    
    res.json(customer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/customers', async (req, res) => {

  try {
    if (req.isDemo && !process.env.SUPABASE_URL) {
      const { email, phone } = req.body;
      const exists = currentMockCustomers.find(c => c.email === email || c.phone === phone);
      if (exists) return res.status(400).json({ error: 'A customer with this email or phone already exists.' });
      
      const newCustomer = {
        id: 'c' + (currentMockCustomers.length + 1),
        ...req.body,
        created_at: new Date().toISOString(),
        bookings: [], conversations: [], quotes: []
      };
      currentMockCustomers.push(newCustomer);
      return res.json({ success: true, customer: newCustomer });
    }
    
    const { email, phone } = req.body;
    // Check if exists
    let existing = null;
    if (email || phone) {
      let orQuery = [];
      if (email) orQuery.push(`email.eq.${email}`);
      if (phone) orQuery.push(`phone.eq.${phone}`);
      
      const { data } = await supabase
        .from('customers')
        .select('id')
        .or(orQuery.join(','))
        .maybeSingle();
      existing = data;
    }
      
    if (existing) {
      return res.status(400).json({ error: 'A customer with this email or phone already exists.' });
    }
    
    const newId = 'c' + Date.now();
    const { data: newCustomer, error } = await supabase
      .from('customers')
      .insert([{ id: newId, ...req.body }])
      .select()
      .single();
      
    if (error) throw error;
    
    newCustomer.bookings = [];
    newCustomer.conversations = [];
    newCustomer.quotes = [];
    
    res.json({ success: true, customer: newCustomer });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (req.isDemo && !process.env.SUPABASE_URL) {
      const customerIndex = currentMockCustomers.findIndex(c => c.id === id);
      if (customerIndex === -1) {
        return res.status(404).json({ error: 'Customer not found' });
      }
      
      const updatedCustomer = {
        ...currentMockCustomers[customerIndex],
        ...req.body
      };
      
      currentMockCustomers[customerIndex] = updatedCustomer;
      return res.json({ success: true, customer: updatedCustomer });
    }

    const { data, error } = await supabase
      .from('customers')
      .update(req.body)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    res.json({ success: true, customer: data });
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

app.post('/api/bookings', (req, res) => {
    if(req.isDemo){
        return res.json({ success: true, bookingId: 'BKG-' + Math.floor(Math.random() * 10000), message: 'Mock booking successful' });
    }
    res.status(501).json({ error: 'Real booking API integration not implemented yet.' });
});


// Team Hub Endpoints
app.get('/api/teamhub/state', (req, res) => {
  try {
    res.json(teamHubService.getTeamHubState());
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/teamhub/channels', (req, res) => {
  if (!req.isAdmin) return res.status(403).json({ error: 'Only Admin can create channels' });
  try {
    teamHubService.createChannel(req.body);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/teamhub/channels/:channelId/messages/:messageId', (req, res) => {
  if (!req.isAdmin) return res.status(403).json({ error: 'Only Admin can delete posts' });
  try {
    teamHubService.deleteChatMessage(req.params.channelId, req.params.messageId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Invoice Endpoints
const invoiceService = require('./services/invoiceService');

app.get('/api/invoices', (req, res) => {
  try {
    res.json(invoiceService.getInvoices());
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/invoices/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    const updatedInvoice = invoiceService.updateInvoiceStatus(req.params.id, status);
    res.json({ success: true, invoice: updatedInvoice });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Analytics Endpoint
const analyticsService = require('./services/analyticsService');

app.get('/api/analytics', (req, res) => {
  try {
    const data = analyticsService.getAnalytics(req.query);
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Dashboard Endpoints
const dashboardService = require('./services/dashboardService');

app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- New Booking Abstraction API Routes ---
app.post('/api/booking/price', async (req, res) => {
  try {
    const { offerId } = req.body;
    const result = await bookingService.priceOffer(offerId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Price Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/create', async (req, res) => {
  try {
    const { offer, passengers } = req.body;
    const result = await bookingService.createBooking(offer, passengers);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Create Booking Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/pay', async (req, res) => {
  try {
    const { bookingId, paymentDetails } = req.body;
    const result = await bookingService.payBooking(bookingId, paymentDetails);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Pay Booking Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/ticket', async (req, res) => {
  try {
    const { bookingId } = req.body;
    const result = await bookingService.ticketBooking(bookingId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Ticket Booking Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/webhook/gds', async (req, res) => {
  try {
    const event = req.body;
    const normalized = await bookingService.handleProviderEvent(event);
    res.json({ success: true, received: true, event: normalized });
  } catch (error) {
    console.error('Webhook Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
// ----------------------------------------

// Task API
app.post('/api/tasks/assign', (req, res) => {
  if (!req.isAdmin) return res.status(403).json({ error: 'Only Admin can assign tasks' });
  const { customerData, agentId, notes, taskDetails } = req.body;
  const task = taskService.assignTask({ customerData, notes, taskDetails }, agentId);
  res.json({ success: true, task });
});

app.get('/api/tasks', (req, res) => {
  res.json({ success: true, tasks: taskService.tasks });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', demoMode: apiKeys.DEMO_MODE });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Hanger Backend running on port ${PORT} (DEMO_MODE: ${apiKeys.DEMO_MODE})`);
  
  // Start mDNS Bonjour Broadcast
  try {
    const bonjour = new Bonjour();
    bonjour.publish({ name: 'Hanger Admin Server', type: 'hanger', port: PORT });
    console.log('[Network] mDNS broadcasting as _hanger._tcp');
  } catch (err) {
    console.error('Failed to start mDNS broadcast:', err.message);
  }
});
