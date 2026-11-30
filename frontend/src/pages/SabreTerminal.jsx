import React, { useState, useRef, useEffect } from 'react';
import { TerminalPanel, TerminalLine, TerminalCursor } from '../components/hanger/terminal-panel';

export default function SabreTerminal() {
  const [history, setHistory] = useState([
    { type: 'input', text: 'SIGN IN' },
    { type: 'output', text: 'SIGN IN ACCEPTED. WELCOME TO SABRE. SYSTEM READY.' },
  ]);
  const [input, setInput] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    setTimeStr(new Date().toISOString().substring(11, 19) + 'Z');
    
    // Update time every second
    const timer = setInterval(() => {
      setTimeStr(new Date().toISOString().substring(11, 19) + 'Z');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    const newHistory = [...history, { type: 'input', text: input }];
    setHistory(newHistory);
    setInput('');
    
    try {
      const res = await fetch('http://localhost:5000/api/sabre/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: input })
      });
      const data = await res.json();
      setHistory(prev => [...prev, { type: 'output', text: data.response || 'NO RESPONSE' }]);
    } catch (err) {
      setHistory(prev => [...prev, { type: 'output', text: 'SYSTEM ERROR: NO CONNECTION' }]);
    }
  };

  useEffect(() => {
    if (endRef.current) {
      endRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [history]);

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 h-full flex flex-col">
      <header className="mb-6 shrink-0">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-signage text-foreground">
          GDS Session
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Direct connection to Sabre host.
        </p>
      </header>
      
      <div className="flex-1 min-h-0">
        <TerminalPanel className="h-full flex flex-col" title={`SABRE LIVE · ${timeStr}`}>
          <div className="flex-1 overflow-y-auto terminal-scrollbar p-2 space-y-1">
            {history.map((line, i) => (
              <TerminalLine key={i} prompt={line.type === 'input' ? '›' : ''} dim={line.type === 'output'}>
                {line.text}
              </TerminalLine>
            ))}
            <form onSubmit={handleSubmit} className="flex gap-2 text-[13px] leading-relaxed mt-2 items-center">
              <span className="select-none opacity-60">›</span>
              <input
                autoFocus
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value.toUpperCase())}
                className="flex-1 bg-transparent border-none outline-none phosphor text-terminal-foreground font-mono"
                spellCheck={false}
              />
              <TerminalCursor />
            </form>
            <div ref={endRef} />
          </div>
        </TerminalPanel>
      </div>
    </div>
  );
}
