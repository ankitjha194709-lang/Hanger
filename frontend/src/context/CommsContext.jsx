import React, { createContext, useContext, useState } from 'react';

const CommsContext = createContext();

export const useComms = () => useContext(CommsContext);

export const CommsProvider = ({ children }) => {
  const [channels, setChannels] = useState([
    { id: 'general', name: 'general', unread: 0 },
    { id: 'ops', name: 'ops-alerts', unread: 2 },
    { id: 'weather', name: 'weather-advisories', unread: 1 },
    { id: 'policy', name: 'policy-updates', unread: 0 },
  ]);

  const [messages, setMessages] = useState({
    'general': [
      { id: 1, sender: 'Admin', time: '09:00 AM', text: 'Welcome to the new desk communications channel.' },
      { id: 2, sender: 'System', time: '09:05 AM', text: 'New message in #general', isSystem: true },
      { id: 3, sender: 'Rahul Das', time: '09:15 AM', text: 'Morning everyone. Agent shifts have been updated for this week.' }
    ],
    'ops': [
      { id: 1, sender: 'System', time: '10:30 AM', text: 'Alert: High call volume detected on trans-pacific routes.', isSystem: true },
      { id: 2, sender: 'Admin', time: '11:45 AM', text: 'Please ensure all upcoming quotes include the new fuel surcharge.' }
    ],
    'weather': [
      { id: 1, sender: 'System', time: '08:00 AM', text: 'Desk Comms: Weather advisory for East Coast flights. Expect delays out of JFK and EWR.', isSystem: true },
    ],
    'policy': [
      { id: 1, sender: 'Admin', time: 'Yesterday', text: 'Reminder: The new refund policy for LCC carriers goes into effect tomorrow.' }
    ]
  });

  const sendMessage = (channelId, text, sender) => {
    const newMessage = {
      id: Date.now(),
      sender: sender || 'System',
      time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      text: text
    };
    
    setMessages(prev => ({
      ...prev,
      [channelId]: [...(prev[channelId] || []), newMessage]
    }));
  };

  const clearUnread = (channelId) => {
    setChannels(prev => prev.map(c => c.id === channelId ? { ...c, unread: 0 } : c));
  };

  const createChannel = async (name) => {
    try {
      const res = await fetch('http://localhost:5000/api/teamhub/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      if (res.ok) {
        const id = name.toLowerCase().replace(/\s+/g, '-');
        setChannels(prev => [...prev, { id, name, unread: 0 }]);
        setMessages(prev => ({ ...prev, [id]: [] }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteMessage = async (channelId, messageId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/teamhub/channels/${channelId}/messages/${messageId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setMessages(prev => ({
          ...prev,
          [channelId]: prev[channelId].filter(m => m.id !== messageId)
        }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <CommsContext.Provider value={{ channels, messages, sendMessage, clearUnread, createChannel, deleteMessage }}>
      {children}
    </CommsContext.Provider>
  );
};
