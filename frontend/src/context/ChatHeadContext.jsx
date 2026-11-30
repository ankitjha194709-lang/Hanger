import React, { createContext, useContext, useState, useCallback } from 'react';

const ChatHeadContext = createContext();

export function useChatHeads() {
  return useContext(ChatHeadContext);
}

export function ChatHeadProvider({ children }) {
  const [activeChats, setActiveChats] = useState([]);

  const openChatHead = useCallback((thread) => {
    setActiveChats((prev) => {
      // Don't add if already exists
      if (prev.find((chat) => chat.id === thread.id)) {
        return prev;
      }
      return [...prev, { ...thread, isOpen: false }];
    });
  }, []);

  const closeChatHead = useCallback((threadId) => {
    setActiveChats((prev) => prev.filter((chat) => chat.id !== threadId));
  }, []);

  const toggleChatWindow = useCallback((threadId) => {
    setActiveChats((prev) => prev.map(chat => 
      chat.id === threadId ? { ...chat, isOpen: !chat.isOpen } : chat
    ));
  }, []);

  const value = {
    activeChats,
    openChatHead,
    closeChatHead,
    toggleChatWindow
  };

  return (
    <ChatHeadContext.Provider value={value}>
      {children}
    </ChatHeadContext.Provider>
  );
}
