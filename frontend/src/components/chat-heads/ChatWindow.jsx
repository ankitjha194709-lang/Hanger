import React, { useState } from 'react';
import { Send, Paperclip, X, MoreVertical } from 'lucide-react';
import { useChatHeads } from '../../context/ChatHeadContext';

export default function ChatWindow({ chat }) {
  const { toggleChatWindow, closeChatHead } = useChatHeads();
  const [replyText, setReplyText] = useState('');
  
  // Create mock messages for display
  const messages = chat.messages || [
    { id: 1, sender: 'client', text: 'Hi, I need to update my flight.', timestamp: '10:45 AM' },
    { id: 2, sender: 'agent', text: 'Hello! I can help with that. What is your PNR?', timestamp: '10:46 AM' }
  ];

  const handleSend = () => {
    if (!replyText.trim()) return;
    // In a real app, this sends to the backend via socket/fetch
    console.log(`Sending reply to ${chat.id}: ${replyText}`);
    setReplyText('');
  };

  return (
    <div className="bg-background border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto h-[450px]">
      {/* Header */}
      <div className="bg-muted p-3 flex items-center justify-between border-b border-border cursor-default">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center font-bold text-xs text-primary">
            {chat.customerName?.substring(0, 2).toUpperCase() || 'CX'}
          </div>
          <div>
            <div className="font-bold text-sm leading-tight">{chat.customerName || 'Client'}</div>
            <div className="text-[10px] text-muted-foreground">{chat.platform || 'WhatsApp'}</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1.5 hover:bg-background rounded-md text-muted-foreground transition-colors">
            <MoreVertical className="size-4" />
          </button>
          <button 
            onClick={() => closeChatHead(chat.id)}
            className="p-1.5 hover:bg-destructive hover:text-destructive-foreground rounded-md text-muted-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 p-3 overflow-y-auto bg-background/50 flex flex-col gap-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.sender === 'agent' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl p-2.5 text-sm shadow-sm ${
              msg.sender === 'agent' 
                ? 'bg-primary text-primary-foreground rounded-br-sm' 
                : 'bg-muted rounded-bl-sm'
            }`}>
              {msg.text}
              <div className={`text-[9px] mt-1 text-right ${msg.sender === 'agent' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                {msg.timestamp}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border bg-background flex items-end gap-2">
        <button className="p-2 text-muted-foreground hover:bg-muted rounded-full transition-colors shrink-0">
          <Paperclip className="size-4" />
        </button>
        <div className="flex-1 bg-muted rounded-xl min-h-[40px] px-3 py-2 flex items-center">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a message..."
            className="w-full bg-transparent border-none outline-none resize-none text-sm max-h-24 overflow-y-auto placeholder:text-muted-foreground"
            rows={1}
          />
        </div>
        <button 
          onClick={handleSend}
          disabled={!replyText.trim()}
          className="p-2 bg-primary text-primary-foreground rounded-full hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100 transition-all shrink-0"
        >
          <Send className="size-4 -ml-0.5" />
        </button>
      </div>
    </div>
  );
}
