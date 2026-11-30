import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { MessageSquare, X, Send, Minus, Users, Paperclip, FileText } from 'lucide-react';

const TEAMMATES = ['Admin', 'Agent', 'Rahul Das', 'Hani Das', 'Bani', 'Ankan', 'Ankit Jha'];

export default function DirectMessaging({ currentUser }) {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [activeChats, setActiveChats] = useState([]); // Array of strings (usernames)
  const [chatHistories, setChatHistories] = useState({}); // { username: [messages] }
  const [minimizedChats, setMinimizedChats] = useState([]); // Array of strings (usernames)
  const [fullscreenMedia, setFullscreenMedia] = useState(null); // For image/video viewer
  
  useEffect(() => {
    if (!currentUser) return;
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('register_user', currentUser);
    });

    if (newSocket.connected) {
      newSocket.emit('register_user', currentUser);
    }

    newSocket.on('online_users', (users) => {
      setOnlineUsers(users);
    });

    newSocket.on('receive_direct_message', ({ threadId, message }) => {
      // Determine who the message is with
      const isFromMe = message.sender === currentUser;
      // We need to extract the other user's name from threadId or message
      // Actually, if we are sender, the other user is recipient. But message only has sender and text.
      // Wait, threadId is `thread_name1_name2`.
      const threadParts = threadId.replace('thread_', '').split('_');
      const otherUser = threadParts.find(p => p.toLowerCase() !== currentUser.toLowerCase().trim()) || threadParts[0];
      // Format it properly from TEAMMATES
      const properOtherUser = TEAMMATES.find(t => t.toLowerCase().trim() === otherUser.toLowerCase()) || otherUser;

      setChatHistories(prev => ({
        ...prev,
        [properOtherUser]: [...(prev[properOtherUser] || []), message]
      }));

      // If we received a message, auto-open the chat box if it's not open
      if (!isFromMe) {
        setActiveChats(prev => prev.includes(properOtherUser) ? prev : [...prev, properOtherUser]);
        setMinimizedChats(prev => prev.filter(c => c !== properOtherUser));
      }
    });

    newSocket.on('direct_messages_history', ({ threadId, messages }) => {
      const threadParts = threadId.replace('thread_', '').split('_');
      const otherUser = threadParts.find(p => p.toLowerCase() !== currentUser.toLowerCase().trim()) || threadParts[0];
      const properOtherUser = TEAMMATES.find(t => t.toLowerCase().trim() === otherUser.toLowerCase()) || otherUser;
      
      setChatHistories(prev => ({
        ...prev,
        [properOtherUser]: messages
      }));
    });

    return () => newSocket.disconnect();
  }, [currentUser]);

  const togglePanel = () => setIsPanelOpen(!isPanelOpen);

  const openChat = (teammate) => {
    if (teammate === currentUser) return;
    if (!activeChats.includes(teammate)) {
      setActiveChats([...activeChats, teammate]);
      if (socket) {
        socket.emit('fetch_direct_messages', { user1: currentUser, user2: teammate });
      }
    }
    setMinimizedChats(minimizedChats.filter(c => c !== teammate));
    setIsPanelOpen(false); // Auto close panel
  };

  const closeChat = (teammate) => {
    setActiveChats(activeChats.filter(c => c !== teammate));
    setMinimizedChats(minimizedChats.filter(c => c !== teammate));
  };

  const toggleMinimize = (teammate) => {
    if (minimizedChats.includes(teammate)) {
      setMinimizedChats(minimizedChats.filter(c => c !== teammate));
    } else {
      setMinimizedChats([...minimizedChats, teammate]);
    }
  };

  return (
    <>
      {/* Floating Panel Toggle Button */}
      <button 
        onClick={togglePanel}
        className="fixed bottom-6 right-6 z-50 p-4 bg-primary text-primary-foreground rounded-full shadow-xl hover:bg-primary/90 transition-transform hover:scale-105 active:scale-95"
      >
        <Users size={24} />
      </button>

      {/* Teammates Slide-out Panel */}
      {isPanelOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-72 bg-card border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
          <div className="p-4 border-b border-border bg-muted/30 flex justify-between items-center">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Users size={18} className="text-primary"/> Teammates
            </h3>
            <button onClick={togglePanel} className="text-muted-foreground hover:text-foreground"><X size={18}/></button>
          </div>
          <div className="overflow-y-auto max-h-[60vh] p-2 space-y-1">
            {TEAMMATES.map(teammate => {
              if (teammate === currentUser) return null;
              const isOnline = onlineUsers.map(u => u.toLowerCase().trim()).includes(teammate.toLowerCase().trim());
              return (
                <button
                  key={teammate}
                  onClick={() => openChat(teammate)}
                  className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors text-left group"
                >
                  <div className="relative">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
                      {teammate.substring(0,2).toUpperCase()}
                    </div>
                    {isOnline && <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-card"></div>}
                  </div>
                  <span className="text-sm font-medium text-foreground flex-1">{teammate}</span>
                  <MessageSquare size={16} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Chat Windows */}
      <div className="fixed bottom-0 right-28 z-40 flex items-end gap-4 px-4 pointer-events-none">
        {activeChats.map(chatUser => {
          const isMinimized = minimizedChats.includes(chatUser);
          const isOnline = onlineUsers.map(u => u.toLowerCase().trim()).includes(chatUser.toLowerCase().trim());
          const messages = chatHistories[chatUser] || [];

          return (
            <ChatWindow 
              key={chatUser}
              chatUser={chatUser}
              isMinimized={isMinimized}
              isOnline={isOnline}
              messages={messages}
              currentUser={currentUser}
              socket={socket}
              onClose={() => closeChat(chatUser)}
              onToggleMinimize={() => toggleMinimize(chatUser)}
              onOpenMedia={setFullscreenMedia}
            />
          );
        })}
      </div>

      {/* Fullscreen Media Viewer */}
      {fullscreenMedia && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center animate-in fade-in">
          <div className="absolute top-4 right-4 flex gap-4">
            <a 
              href={fullscreenMedia.url} 
              target="_blank" 
              rel="noreferrer" 
              download={fullscreenMedia.name}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
              title="Download"
            >
              <Paperclip size={24} />
            </a>
            <button 
              onClick={() => setFullscreenMedia(null)}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            >
              <X size={24} />
            </button>
          </div>
          {fullscreenMedia.type.startsWith('image/') ? (
            <img src={fullscreenMedia.url} alt={fullscreenMedia.name} className="max-w-[90vw] max-h-[90vh] object-contain" />
          ) : (
            <video src={fullscreenMedia.url} controls autoPlay className="max-w-[90vw] max-h-[90vh]" />
          )}
        </div>
      )}
    </>
  );
}

function ChatWindow({ chatUser, isMinimized, isOnline, messages, currentUser, socket, onClose, onToggleMinimize, onOpenMedia }) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isMinimized]);

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!input.trim() || !socket) return;
    
    // Emit to backend
    socket.emit('send_direct_message', {
      sender: currentUser,
      recipient: chatUser,
      text: input.trim()
    });
    
    setInput('');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:5000/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      if (data.success) {
        socket.emit('send_direct_message', {
          sender: currentUser,
          recipient: chatUser,
          text: `Shared a file: ${data.name}`,
          attachment: {
            url: data.url, // Store relative URL
            name: data.name,
            type: data.type
          }
        });
      }
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setIsUploading(false);
      e.target.value = ''; // Reset input
    }
  };

  return (
    <div className={`w-72 bg-card border border-border shadow-2xl flex flex-col transition-all duration-300 pointer-events-auto rounded-t-xl ${isMinimized ? 'h-12' : 'h-[400px]'}`}>
      {/* Chat Header */}
      <div 
        className="h-12 bg-muted/50 border-b border-border flex items-center justify-between px-3 cursor-pointer rounded-t-xl shrink-0"
        onClick={onToggleMinimize}
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-semibold">
              {chatUser.substring(0,1).toUpperCase()}
            </div>
            {isOnline && <div className="absolute bottom-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-card"></div>}
          </div>
          <span className="text-sm font-semibold text-foreground truncate">{chatUser}</span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <button className="p-1 hover:text-foreground hover:bg-muted rounded" onClick={(e) => { e.stopPropagation(); onToggleMinimize(); }}>
            <Minus size={14} />
          </button>
          <button className="p-1 hover:text-destructive hover:bg-destructive/10 rounded" onClick={(e) => { e.stopPropagation(); onClose(); }}>
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Chat Body */}
      {!isMinimized && (
        <>
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-background">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <MessageSquare className="text-muted-foreground/30 mb-2" size={32} />
                <p className="text-xs text-muted-foreground">This is the beginning of your direct message history with {chatUser}.</p>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isMe = msg.sender === currentUser;
                const hasAttachment = !!msg.attachment;
                const isImage = hasAttachment && typeof msg.attachment.type === 'string' && msg.attachment.type.startsWith('image/');
                const isVideo = hasAttachment && typeof msg.attachment.type === 'string' && msg.attachment.type.startsWith('video/');
                
                // Ensure media URL points to the Admin's LAN IP if it's a relative path
                const mediaUrl = hasAttachment ? 
                  (msg.attachment.url.startsWith('http') ? msg.attachment.url : `http://192.168.1.6:5000${msg.attachment.url}`) 
                  : '';

                return (
                  <div key={msg.id || idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm ${isMe ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-muted text-foreground rounded-bl-sm'}`}>
                      {hasAttachment ? (
                        <div className="flex flex-col gap-2">
                          {isImage && (
                            <img 
                              src={mediaUrl} 
                              alt={msg.attachment.name} 
                              onClick={() => onOpenMedia({ url: mediaUrl, type: msg.attachment.type, name: msg.attachment.name })}
                              className="max-w-full rounded-md max-h-40 object-cover cursor-pointer hover:opacity-90 transition-opacity" 
                            />
                          )}
                          {isVideo && (
                            <video 
                              src={mediaUrl} 
                              className="max-w-full rounded-md max-h-40 bg-black cursor-pointer hover:opacity-90 transition-opacity" 
                              onClick={() => onOpenMedia({ url: mediaUrl, type: msg.attachment.type, name: msg.attachment.name })}
                            />
                          )}
                          {!isImage && !isVideo && (
                            <a href={mediaUrl} target="_blank" rel="noreferrer" download={msg.attachment.name} className="flex items-center gap-2 underline">
                              <FileText size={16} />
                              <span className="truncate">{msg.attachment.name}</span>
                            </a>
                          )}
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <span className="text-xs opacity-80">{msg.text}</span>
                            <a href={mediaUrl} target="_blank" rel="noreferrer" download={msg.attachment.name} className="opacity-70 hover:opacity-100" title="Download">
                              <Paperclip size={12} />
                            </a>
                          </div>
                        </div>
                      ) : (
                        msg.text
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground mt-1 px-1">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSend} className="p-3 bg-card border-t border-border shrink-0">
            <div className="flex items-center gap-2 bg-background border border-border rounded-full pr-1.5 pl-3 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
              />
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="p-1.5 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
              >
                <Paperclip size={16} />
              </button>
              <input
                type="text"
                placeholder={isUploading ? "Uploading..." : "Message..."}
                value={input}
                onChange={e => setInput(e.target.value)}
                disabled={isUploading}
                className="flex-1 bg-transparent py-2 text-sm outline-none text-foreground placeholder:text-muted-foreground"
              />
              <button 
                type="submit" 
                disabled={(!input.trim() && !isUploading) || isUploading}
                className="p-1.5 bg-primary text-primary-foreground rounded-full disabled:opacity-50 hover:bg-primary/90 transition-colors"
              >
                <Send size={14} className="ml-0.5" />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
