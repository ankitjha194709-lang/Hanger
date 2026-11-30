import React, { useRef, useState, useEffect } from 'react';
import { useChatHeads } from '../../context/ChatHeadContext';
import ChatHead from './ChatHead';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2 } from 'lucide-react';

export default function ChatHeadsContainer() {
  const { activeChats } = useChatHeads();
  const constraintsRef = useRef(null);
  const binRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isOverBin, setIsOverBin] = useState(false);

  // If no active chats, we still render the container so it's ready, but it's pointer-events-none
  if (activeChats.length === 0) return null;

  return (
    <>
      <div 
        ref={constraintsRef} 
        className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden"
      >
        {activeChats.map((chat, index) => (
          <ChatHead 
            key={chat.id} 
            chat={chat} 
            index={index}
            constraintsRef={constraintsRef} 
            binRef={binRef}
            setIsDragging={setIsDragging}
            setIsOverBin={setIsOverBin}
          />
        ))}
      </div>

      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9998] pointer-events-none"
          >
            <div 
              ref={binRef}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 ${
                isOverBin 
                  ? 'bg-destructive scale-125 text-destructive-foreground shadow-xl shadow-destructive/50' 
                  : 'bg-background/80 backdrop-blur border-2 border-muted-foreground/30 text-muted-foreground scale-100 shadow-lg'
              }`}
            >
              <Trash2 className="size-6" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
