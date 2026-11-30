import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Send, Phone, Mail, MoreVertical, Search, CheckCircle2, User, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useChatHeads } from '../context/ChatHeadContext';
import { MonoLabel, TicketCard } from '../components/hanger/ui';

export default function Inbox() {
  const { user } = useAuth();
  const { openChatHead } = useChatHeads();
  const location = useLocation();
  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const chatContainerRef = useRef(null);

  useEffect(() => {
    fetchThreads();
  }, []);

  const fetchThreads = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/inbox/threads');
      const data = await res.json();
      const validThreads = Array.isArray(data) ? data : [];
      setThreads(validThreads);
      
      const targetCustomer = location.state?.activeCustomer;
      if (validThreads.length > 0) {
        if (targetCustomer) {
          const match = validThreads.find(t => t.customerName === targetCustomer);
          if (match) {
            setActiveThreadId(match.id);
            markAsRead(match.id);
          } else if (!activeThreadId) {
            setActiveThreadId(validThreads[0].id);
          }
        } else if (!activeThreadId) {
          setActiveThreadId(validThreads[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch threads");
    }
  };

  const markAsRead = async (threadId) => {
    try {
      await fetch('http://localhost:5000/api/inbox/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId })
      });
      fetchThreads();
    } catch (err) {
      console.error(err);
    }
  };

  const handleThreadClick = (id) => {
    setActiveThreadId(id);
    markAsRead(id);
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    try {
      await fetch('http://localhost:5000/api/inbox/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId: activeThreadId, text: replyText, agentName: user?.name })
      });
      setReplyText('');
      fetchThreads();
    } catch (err) {
      console.error("Failed to send reply");
    }
  };

  const simulateIncomingMessage = () => {
    const mockThread = {
      id: 'mock-' + Date.now(),
      customerName: 'Alex Johnson',
      channel: 'whatsapp',
      unreadCount: 1,
      messages: [
        { id: 1, sender: 'client', text: 'Hey, I want to rebook my flight for tomorrow.', timestamp: new Date().toISOString() }
      ]
    };
    openChatHead(mockThread);
  };

  // Auto-scroll to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [threads, activeThreadId]);

  const activeThread = threads.find(t => t.id === activeThreadId);

  return (
    <div className="flex-1 w-full flex flex-col pb-6 pr-2 overflow-hidden mx-auto max-w-[1400px] px-6 py-6">
      <div className="mb-6 flex-shrink-0 flex items-start justify-between">
        <div>
          <MonoLabel>Communications</MonoLabel>
          <h2 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground flex items-center gap-3">
            <MessageSquare className="text-primary" size={28}/>
            Inbox
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">Manage WhatsApp and Email threads directly from your local PC database.</p>
        </div>
        <button 
          onClick={simulateIncomingMessage}
          className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 font-mono text-xs uppercase tracking-wider font-bold px-4 py-2 rounded-md transition-colors shadow-sm"
        >
          Simulate Incoming Message
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
        
        {/* LEFT PANEL: Thread List */}
        <TicketCard className="w-full lg:w-[350px] flex-shrink-0 flex flex-col overflow-hidden p-0">
          <div className="p-4 border-b border-border bg-card">
            <div className="relative mb-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
              <input type="text" placeholder="Search conversations..." className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-md text-foreground outline-none focus:border-primary/40 focus:ring-2 focus:ring-ring/40 text-sm"/>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Unread Only</span>
              <button 
                onClick={() => setShowUnreadOnly(!showUnreadOnly)}
                className={`w-9 h-5 flex items-center rounded-full p-1 transition-colors ${showUnreadOnly ? 'bg-primary' : 'bg-muted border border-border'}`}
              >
                <div className={`bg-white w-3 h-3 rounded-full shadow-sm transform transition-transform ${showUnreadOnly ? 'translate-x-4' : 'translate-x-0'}`}></div>
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {threads
              .filter(t => showUnreadOnly ? t.unreadCount > 0 : true)
              .map(thread => {
                const lastMessage = thread.messages[thread.messages.length - 1];
                const isUnread = thread.unreadCount > 0;
                
                return (
                  <div 
                    key={thread.id} 
                    onClick={() => handleThreadClick(thread.id)}
                    className={`p-4 border-b border-border cursor-pointer transition-colors ${activeThreadId === thread.id ? 'bg-primary/5 border-l-2 border-l-primary' : 'hover:bg-muted border-l-2 border-l-transparent'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <h4 className={`text-sm font-semibold ${isUnread ? 'text-foreground' : 'text-muted-foreground'}`}>{thread.customerName}</h4>
                      <span className="text-[10px] text-muted-foreground font-semibold">
                        {lastMessage ? new Date(lastMessage.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <p className={`truncate pr-4 ${isUnread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                        {lastMessage?.sender === 'agent' ? 'You: ' : ''}{lastMessage?.text}
                      </p>
                      {isUnread && (
                        <span className="bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{thread.unreadCount}</span>
                      )}
                    </div>
                    <div className="mt-3">
                      {thread.channel === 'whatsapp' 
                        ? <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-success bg-success/10 px-2 py-0.5 rounded"><Phone size={10}/> WhatsApp</span>
                        : <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded"><Mail size={10}/> Email</span>
                      }
                    </div>
                  </div>
                );
              })}
          </div>
        </TicketCard>

        {/* RIGHT PANEL: Chat Window */}
        {activeThread ? (
          <TicketCard className="flex-1 flex flex-col relative overflow-hidden p-0">
            {/* Header */}
            <div className="h-16 border-b border-border bg-card flex items-center justify-between px-6 z-10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-md bg-muted border border-border flex items-center justify-center">
                  <User className="text-primary" size={18} />
                </div>
                <div>
                  <h3 className="text-foreground font-semibold text-sm">{activeThread.customerName}</h3>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                    {activeThread.channel === 'whatsapp' ? 'WhatsApp Business' : 'Email Thread'}
                  </p>
                </div>
              </div>
              <button className="text-muted-foreground hover:text-foreground"><MoreVertical size={18} /></button>
            </div>

            {/* Chat History */}
            <div ref={chatContainerRef} className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
              {activeThread.messages.map((msg, idx) => {
                const isAgent = msg.sender === 'agent';
                return (
                  <div key={msg.id} className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-end gap-2 max-w-[75%]">
                      {!isAgent && (
                        <div className="w-6 h-6 rounded-full bg-muted border border-border flex items-center justify-center flex-shrink-0">
                          <span className="text-[10px] text-muted-foreground font-bold">{activeThread.customerName.charAt(0)}</span>
                        </div>
                      )}
                      
                      <div className={`p-4 rounded-md shadow-sm ${isAgent ? 'bg-primary text-white rounded-br-sm' : 'bg-card text-foreground rounded-bl-sm border border-border'}`}>
                        <p className="text-sm leading-relaxed">{msg.text}</p>
                        
                        <div className={`mt-2 flex items-center justify-end gap-2 text-[10px] font-semibold ${isAgent ? 'text-white/80' : 'text-muted-foreground'}`}>
                          <span>{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          {isAgent && <CheckCircle2 size={12} />}
                        </div>
                      </div>
                    </div>
                    
                    {/* Demo Label for Agent Replies */}
                    {isAgent && msg.demoLabel && (
                      <span className="text-[10px] text-muted-foreground mt-1 mr-2 italic">{msg.demoLabel}</span>
                    )}
                    {isAgent && !msg.demoLabel && (
                      <span className="text-[10px] text-muted-foreground font-semibold mt-1 mr-2">{msg.agentName}</span>
                    )}
                  </div>
                );
              })}

            </div>

            {/* Composer */}
            <div className="p-4 bg-card border-t border-border z-10 shrink-0">
              <form onSubmit={handleSendReply} className="flex gap-3">
                <input 
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Reply via ${activeThread.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}...`}
                  className="flex-1 bg-card border border-border rounded-md px-4 py-2.5 text-foreground text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-ring/40"
                />
                <button 
                  type="submit"
                  disabled={!replyText.trim()}
                  className="bg-primary hover:bg-primary/90 disabled:opacity-50 text-white px-4 rounded-md flex items-center justify-center transition-colors shadow-sm"
                >
                  <Send size={18} className={replyText.trim() ?"ml-1":""} />
                </button>
              </form>
              <div className="mt-3 text-center">
                <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                  Secure Local Mode: Messages are saved directly to your local PC.
                </span>
              </div>
            </div>
          </TicketCard>
        ) : (
          <TicketCard className="flex-1 flex items-center justify-center p-0">
            <div className="text-center text-muted-foreground">
              <MessageSquare size={48} className="mx-auto mb-4 opacity-20 text-primary"/>
              <p className="text-sm">Select a conversation to start messaging</p>
            </div>
          </TicketCard>
        )}

      </div>
    </div>
  );
}
