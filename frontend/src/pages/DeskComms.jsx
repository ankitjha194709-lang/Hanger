import React, { useState, useEffect, useRef } from 'react';
import { Hash, Radio, Send, Search, Bell, Users, MoreVertical, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { MonoLabel, TicketCard } from '../components/hanger/ui';
import { useAuth } from '../context/AuthContext';
import { useComms } from '../context/CommsContext';

export default function DeskComms() {
  const { user } = useAuth();
  const { channels, messages, sendMessage, clearUnread, createChannel, deleteMessage } = useComms();
  
  const [activeChannelId, setActiveChannelId] = useState('general');
  const [newChannelName, setNewChannelName] = useState('');
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);
  
  const [replyText, setReplyText] = useState('');
  const chatContainerRef = useRef(null);

  const activeChannel = channels.find(c => c.id === activeChannelId);
  const activeMessages = messages[activeChannelId] || [];

  const handleSend = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    
    sendMessage(activeChannelId, replyText, user?.name);
    setReplyText('');
  };

  const handleChannelClick = (id) => {
    setActiveChannelId(id);
    clearUnread(id);
  };

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [activeMessages, activeChannelId]);

  return (
    <div className="flex-1 w-full flex flex-col pb-6 pr-2 overflow-hidden mx-auto max-w-[1400px] px-6 py-6">
      <div className="mb-6 flex-shrink-0">
        <MonoLabel>Desk Communications</MonoLabel>
        <h2 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground flex items-center gap-3">
          <Radio className="text-blue-500" size={28}/>
          Comms Channel
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">Priority directives, policy updates, and inter-desk coordination.</p>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
        
        {/* LEFT PANEL: Channel List */}
        <TicketCard className="w-full lg:w-[280px] flex-shrink-0 flex flex-col overflow-hidden p-0">
          <div className="p-4 border-b border-border bg-card flex justify-between items-center">
            <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
              <Hash size={16} className="text-muted-foreground" /> Channels
            </h3>
            <button 
              onClick={() => setIsCreatingChannel(!isCreatingChannel)}
              className="text-muted-foreground hover:text-primary transition-colors p-1"
              title="Create Channel (Admin Only)"
            >
              <Plus size={16} />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
            {isCreatingChannel && (
              <div className="mb-2 px-1">
                <input 
                  type="text" 
                  value={newChannelName}
                  onChange={e => setNewChannelName(e.target.value)}
                  placeholder="channel-name"
                  className="w-full bg-background border border-border rounded-md px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary/50"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newChannelName.trim()) {
                      createChannel(newChannelName);
                      setNewChannelName('');
                      setIsCreatingChannel(false);
                    }
                  }}
                />
              </div>
            )}
            {channels.map(channel => {
              const isActive = activeChannelId === channel.id;
              const hasUnread = channel.unread > 0;
              return (
                <button 
                  key={channel.id} 
                  onClick={() => handleChannelClick(channel.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md transition-colors text-sm ${isActive ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Hash size={16} className={isActive ? 'text-primary' : 'text-muted-foreground opacity-70'} />
                    <span className="truncate">{channel.name}</span>
                  </div>
                  {hasUnread && !isActive && (
                    <span className="bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{channel.unread}</span>
                  )}
                </button>
              );
            })}
          </div>
        </TicketCard>

        {/* RIGHT PANEL: Chat Window */}
        <TicketCard className="flex-1 flex flex-col relative overflow-hidden p-0">
          {/* Header */}
          <div className="h-16 border-b border-border bg-card flex items-center justify-between px-6 z-10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-muted border border-border flex items-center justify-center text-primary">
                <Hash size={20} />
              </div>
              <div>
                <h3 className="text-foreground font-semibold text-sm">#{activeChannel?.name}</h3>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                  Company wide channel
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors">
                <Users size={18} />
              </button>
              <button className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors">
                <Bell size={18} />
              </button>
            </div>
          </div>

          {/* Chat History */}
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
            {activeMessages.length === 0 ? (
              <div className="text-center text-muted-foreground py-10">
                <MessageSquare size={40} className="mx-auto mb-3 opacity-20"/>
                <p className="text-sm">No messages yet.</p>
              </div>
            ) : (
              activeMessages.map((msg, idx) => {
                const isSystem = msg.isSystem;
                const isMe = msg.sender === (user?.name || 'You');
                
                if (isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center my-4">
                      <span className="bg-muted border border-border px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {msg.time} • {msg.text}
                      </span>
                    </div>
                  );
                }
                
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-end gap-2 max-w-[80%]">
                      {!isMe && (
                        <div className="w-8 h-8 rounded-full bg-primary/20 text-primary border border-primary/30 flex items-center justify-center flex-shrink-0">
                          <span className="text-[12px] font-bold">{msg.sender.charAt(0)}</span>
                        </div>
                      )}
                      
                      <div className={`p-4 rounded-md shadow-sm relative group ${isMe ? 'bg-primary text-white rounded-br-sm' : 'bg-card text-foreground rounded-bl-sm border border-border'}`}>
                        {!isMe && <div className="text-[11px] font-bold text-primary mb-1">{msg.sender}</div>}
                        <p className="text-sm leading-relaxed">{msg.text}</p>
                        <div className={`mt-2 flex items-center justify-end gap-2 text-[10px] font-semibold ${isMe ? 'text-white/80' : 'text-muted-foreground'}`}>
                          <span>{msg.time}</span>
                        </div>
                        {/* Admin Delete Button */}
                        <button 
                          onClick={() => deleteMessage(activeChannelId, msg.id)}
                          className={`absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-black/20 ${isMe ? 'text-white' : 'text-red-500'}`}
                          title="Delete Post (Admin Only)"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Composer */}
          <div className="p-4 bg-card border-t border-border z-10 shrink-0">
            <form onSubmit={handleSend} className="flex gap-3">
              <input 
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Message #${activeChannel?.name}...`}
                className="flex-1 bg-background border border-border rounded-md px-4 py-2.5 text-foreground text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-ring/40"
              />
              <button 
                type="submit"
                disabled={!replyText.trim()}
                className="bg-primary hover:bg-primary/90 disabled:opacity-50 text-white px-4 rounded-md flex items-center justify-center transition-colors shadow-sm"
              >
                <Send size={18} className={replyText.trim() ? "ml-1" : ""} />
              </button>
            </form>
          </div>
        </TicketCard>
      </div>
    </div>
  );
}
