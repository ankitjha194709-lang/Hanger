import React, { useRef, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { useChatHeads } from '../../context/ChatHeadContext';
import ChatWindow from './ChatWindow';

export default function ChatHead({ chat, index, constraintsRef, binRef, setIsDragging, setIsOverBin }) {
  const { closeChatHead, toggleChatWindow } = useChatHeads();
  const controls = useAnimation();
  const iconRef = useRef(null);
  const [isLeft, setIsLeft] = useState(true);

  // Initial animation: slide in from left
  React.useEffect(() => {
    controls.start({ x: 20, y: 100 + (index * 80) });
  }, [controls, index]);

  const checkBinCollision = (info) => {
    if (!binRef.current) return false;
    const binRect = binRef.current.getBoundingClientRect();
    const x = info.point.x;
    const y = info.point.y;
    
    // Check if pointer is over the bin area (with some padding)
    const isOver = (
      x > binRect.left - 20 &&
      x < binRect.right + 20 &&
      y > binRect.top - 20 &&
      y < binRect.bottom + 20
    );
    return isOver;
  };

  const handleDragStart = () => {
    setIsDragging(true);
    if (chat.isOpen) {
      toggleChatWindow(chat.id); // close window on drag
    }
  };

  const handleDrag = (event, info) => {
    setIsOverBin(checkBinCollision(info));
  };

  const handleDragEnd = (event, info) => {
    setIsDragging(false);
    const isOver = checkBinCollision(info);
    setIsOverBin(false);

    if (isOver) {
      // Animate into bin and close
      controls.start({
        scale: 0,
        opacity: 0,
        transition: { duration: 0.2 }
      }).then(() => {
        closeChatHead(chat.id);
      });
    } else {
      // Snap to edge
      const screenWidth = window.innerWidth;
      const x = info.point.x;
      const snapToLeft = x < screenWidth / 2;
      const snapX = snapToLeft ? 20 : screenWidth - 80;
      
      setIsLeft(snapToLeft);
      controls.start({
        x: snapX,
        transition: { type: 'spring', stiffness: 300, damping: 25 }
      });
    }
  };

  return (
    <motion.div
      ref={iconRef}
      drag
      dragConstraints={constraintsRef}
      dragElastic={0.2}
      dragMomentum={false}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      animate={controls}
      initial={{ x: -100, y: 100 + (index * 80) }}
      className="absolute pointer-events-auto z-[10000]"
      style={{ touchAction: 'none' }}
    >
      <div className="relative group">
        <button
          onClick={() => toggleChatWindow(chat.id)}
          className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl flex items-center justify-center font-bold text-lg overflow-hidden border-2 border-background/50 hover:scale-105 transition-transform"
        >
          {chat.avatarUrl ? (
            <img src={chat.avatarUrl} alt={chat.customerName} className="w-full h-full object-cover" />
          ) : (
            chat.customerName?.substring(0, 2).toUpperCase() || 'CX'
          )}
        </button>
        
        {/* Unread badge */}
        {chat.unreadCount > 0 && !chat.isOpen && (
          <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold shadow-sm">
            {chat.unreadCount}
          </span>
        )}

        {/* Floating Chat Window Popup */}
        {chat.isOpen && (
          <div className={`absolute top-0 w-80 sm:w-96 drop-shadow-2xl ${isLeft ? 'left-full ml-4' : 'right-full mr-4'}`}>
            <ChatWindow chat={chat} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
