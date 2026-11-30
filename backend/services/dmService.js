const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');
const DM_FILE = path.join(DATA_DIR, 'direct_messages.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DM_FILE)) fs.writeFileSync(DM_FILE, JSON.stringify({}, null, 2));

const getThreadId = (user1, user2) => {
  const users = [user1.toLowerCase().trim(), user2.toLowerCase().trim()].sort();
  return `thread_${users[0]}_${users[1]}`;
};

const loadThreads = () => {
  try {
    return JSON.parse(fs.readFileSync(DM_FILE, 'utf8'));
  } catch (e) {
    return {};
  }
};

const saveThreads = (threads) => {
  fs.writeFileSync(DM_FILE, JSON.stringify(threads, null, 2));
};

const dmService = {
  getThreadId,
  getThreadMessages: (threadId) => loadThreads()[threadId] || [],
  addMessage: (threadId, message) => {
    const threads = loadThreads();
    if (!threads[threadId]) threads[threadId] = [];
    const newMessage = { id: `dm_${Date.now()}`, timestamp: new Date().toISOString(), ...message };
    threads[threadId].push(newMessage);
    saveThreads(threads);
    return newMessage;
  },
  getUserThreads: (username) => {
    const threads = loadThreads();
    const searchString1 = `_${username.toLowerCase().trim()}`;
    const searchString2 = `thread_${username.toLowerCase().trim()}_`;
    const userThreads = {};
    for (const [threadId, messages] of Object.entries(threads)) {
      if (threadId.includes(searchString1) || threadId.startsWith(searchString2)) {
        userThreads[threadId] = messages;
      }
    }
    return userThreads;
  }
};

module.exports = dmService;
