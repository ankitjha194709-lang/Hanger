const fs = require('fs');
const path = require('path');
const apiKeys = require('../../config/api-keys');

const DATA_DIR = path.join(__dirname, '../data');
const INBOX_FILE = path.join(DATA_DIR, 'inbox.json');

// Pre-seeded data
const initialThreads = [
  {
    id: 't_101',
    customerId: '1',
    customerName: 'Rahul Sharma',
    channel: 'whatsapp',
    unreadCount: 2,
    messages: [
      { id: 'm_1', sender: 'customer', text: 'Hi, I am looking for a flight to Sydney next month.', timestamp: '2024-12-01T10:00:00Z' },
      { id: 'm_2', sender: 'customer', text: 'Can you share some cheap options?', timestamp: '2024-12-01T10:05:00Z' }
    ]
  },
  {
    id: 't_102',
    customerId: '2',
    customerName: 'Priya Patel',
    channel: 'email',
    unreadCount: 0,
    messages: [
      { id: 'm_3', sender: 'customer', text: 'Please send the quotation for the Melbourne trip.', timestamp: '2024-11-28T14:30:00Z' },
      { id: 'm_4', sender: 'agent', agentName: 'Hani Das', text: 'Hi Priya, I have attached the quotation.', timestamp: '2024-11-28T15:00:00Z' }
    ]
  },
  {
    id: 't_103',
    customerId: '3',
    customerName: 'Amit Kumar',
    channel: 'whatsapp',
    unreadCount: 1,
    messages: [
      { id: 'm_5', sender: 'customer', text: 'Is the baggage allowance 30kg for the Singapore Airlines flight?', timestamp: '2024-12-02T09:15:00Z' }
    ]
  }
];

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(INBOX_FILE)) {
  fs.writeFileSync(INBOX_FILE, JSON.stringify(initialThreads, null, 2));
}

const getThreads = () => {
  const data = fs.readFileSync(INBOX_FILE, 'utf8');
  return JSON.parse(data);
};

const saveThreads = (threads) => {
  fs.writeFileSync(INBOX_FILE, JSON.stringify(threads, null, 2));
};

const addReply = async (threadId, text, agentName) => {
  const threads = getThreads();
  const threadIndex = threads.findIndex(t => t.id === threadId);
  
  if (threadIndex === -1) throw new Error("Thread not found");
  
  const newMessage = {
    id: `m_${Date.now()}`,
    sender: 'agent',
    agentName: agentName || 'System',
    text,
    timestamp: new Date().toISOString(),
    demoLabel: apiKeys.DEMO_MODE ? 'Demo — not delivered externally' : null
  };

  threads[threadIndex].messages.push(newMessage);
  threads[threadIndex].unreadCount = 0; // mark read on reply
  
  saveThreads(threads);

  // Live Mode Network Call Simulation
  if (!apiKeys.DEMO_MODE) {
    console.log(`[inboxService] LIVE_MODE: Sending message via ${threads[threadIndex].channel} to customer ${threads[threadIndex].customerId}`);
    // await resend.emails.send(...) or axios.post(whatsapp_api)
  }

  return threads[threadIndex];
};

const markRead = (threadId) => {
  const threads = getThreads();
  const threadIndex = threads.findIndex(t => t.id === threadId);
  if (threadIndex !== -1) {
    threads[threadIndex].unreadCount = 0;
    saveThreads(threads);
  }
};

module.exports = {
  getThreads,
  addReply,
  markRead
};
