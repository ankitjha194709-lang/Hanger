const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');
const TEAMHUB_FILE = path.join(DATA_DIR, 'teamhub.json');

const initialState = {
  scoreboard: [
    { id: 1, agentName: 'Rahul Das', role: 'Admin', leads: 45, bookings: 12, revenue: 18500 },
    { id: 2, agentName: 'Hani Das', role: 'Senior Agent', leads: 60, bookings: 18, revenue: 27000 },
    { id: 3, agentName: 'Bani', role: 'Agent', leads: 30, bookings: 5, revenue: 6500 },
    { id: 4, agentName: 'Ankan', role: 'Agent', leads: 35, bookings: 7, revenue: 9200 },
    { id: 5, agentName: 'Ankit Jha', role: 'Demo Agent', leads: 0, bookings: 0, revenue: 0 }
  ],
  channels: [
    { id: 'general', name: 'general', messages: [
      { id: 'm1', sender: 'Rahul Das', text: 'Good morning team! Let’s push for those Australia flights this week.', timestamp: '2024-12-05T09:00:00Z' }
    ]},
    { id: 'fare-alerts', name: 'fare-alerts', messages: [
      { id: 'm2', sender: 'Hanger Bot', text: '🚨 Alert: Qantas SYD-DEL dropped to $850 for June dates.', timestamp: '2024-12-05T10:15:00Z' }
    ]},
    { id: 'bookings', name: 'bookings', messages: [] }
  ],
  kanban: {
    todo: [
      { id: 't1', title: 'Quote for John Smith', customer: 'John Smith' },
      { id: 't2', title: 'Follow up on SYD-LHR group', customer: 'Sarah Connor' }
    ],
    inProgress: [
      { id: 't3', title: 'Payment pending for PNR XJ9T2P', customer: 'Aarav Kumar' }
    ],
    done: []
  }
};

// Ensure data directory and file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(TEAMHUB_FILE)) {
  fs.writeFileSync(TEAMHUB_FILE, JSON.stringify(initialState, null, 2));
}

let ioInstance = null;

const setIo = (io) => {
  ioInstance = io;
};

const getTeamHubState = () => {
  const data = fs.readFileSync(TEAMHUB_FILE, 'utf8');
  return JSON.parse(data);
};

const saveTeamHubState = (state) => {
  fs.writeFileSync(TEAMHUB_FILE, JSON.stringify(state, null, 2));
};

const broadcastBooking = (bookingData, agentName) => {
  const state = getTeamHubState();
  
  // 1. Update Scoreboard
  const agentScore = state.scoreboard.find(a => a.agentName === agentName);
  if (agentScore) {
    agentScore.bookings += 1;
    agentScore.revenue += Number(bookingData.totalPrice || 0);
  }

  // 2. Post to #bookings
  const botMessage = {
    id: `m_${Date.now()}`,
    sender: 'Hanger Bot',
    text: `🎉 **${agentName}** just confirmed a booking for **${bookingData.customerName || 'Customer'}**! Route: ${bookingData.route} | Revenue: $${bookingData.totalPrice}`,
    timestamp: new Date().toISOString()
  };
  const bookingsChannel = state.channels.find(c => c.id === 'bookings');
  if (bookingsChannel) {
    bookingsChannel.messages.push(botMessage);
  }

  // 3. Update Kanban (Move to Done)
  // Simple simulation: just add a new Done task representing the booking
  state.kanban.done.push({
    id: `t_${Date.now()}`,
    title: `Process PNR ${bookingData.pnr}`,
    customer: bookingData.customerName || 'Customer'
  });

  saveTeamHubState(state);

  // Broadcast to all connected clients
  if (ioInstance) {
    ioInstance.emit('teamhub_update', state);
  }
};

const addChatMessage = (channelId, message) => {
  const state = getTeamHubState();
  const channel = state.channels.find(c => c.id === channelId);
  if (channel) {
    channel.messages.push(message);
    saveTeamHubState(state);
    if (ioInstance) {
      ioInstance.emit('teamhub_update', state);
    }
  }
};

const deleteChatMessage = (channelId, messageId) => {
  const state = getTeamHubState();
  const channel = state.channels.find(c => c.id === channelId);
  if (channel) {
    channel.messages = channel.messages.filter(m => m.id !== messageId);
    saveTeamHubState(state);
    if (ioInstance) {
      ioInstance.emit('teamhub_update', state);
    }
  }
};

const createChannel = (channelData) => {
  const state = getTeamHubState();
  state.channels.push({
    id: channelData.name.toLowerCase().replace(/\s+/g, '-'),
    name: channelData.name,
    messages: []
  });
  saveTeamHubState(state);
  if (ioInstance) {
    ioInstance.emit('teamhub_update', state);
  }
};

const moveKanbanTask = (taskId, sourceCol, destCol) => {
  const state = getTeamHubState();
  const taskIndex = state.kanban[sourceCol].findIndex(t => t.id === taskId);
  if (taskIndex > -1) {
    const [task] = state.kanban[sourceCol].splice(taskIndex, 1);
    state.kanban[destCol].push(task);
    saveTeamHubState(state);
    if (ioInstance) {
      ioInstance.emit('teamhub_update', state);
    }
  }
};

module.exports = {
  setIo,
  getTeamHubState,
  broadcastBooking,
  addChatMessage,
  deleteChatMessage,
  createChannel,
  moveKanbanTask
};
