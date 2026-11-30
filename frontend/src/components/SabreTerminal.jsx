import React, { useState, useEffect, useRef } from 'react';
import { TerminalSquare } from 'lucide-react';

export default function SabreTerminal({ initialCommand = '', onCommandExecuted = () => {} }) {
  const [timestamp, setTimestamp] = useState('');
  
  useEffect(() => {
    setTimestamp(new Date().toUTCString());
  }, []);

  const [history, setHistory] = useState([
    { type: 'dim', text: 'SABRE INTERACT · SESSION AA1-HANGER · SYD DESK' },
    { type: 'dim', text: `AGENT · PCC 8X9K · ${timestamp || 'LOADING...'}` },
    { type: 'dim', text: 'type HELP for common entries' },
  ]);
  const [input, setInput] = useState(initialCommand);
  const [loading, setLoading] = useState(false);
  const terminalEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (timestamp) {
      setHistory(prev => {
        const newHistory = [...prev];
        newHistory[1] = { type: 'dim', text: `AGENT · PCC 8X9K · ${timestamp}` };
        return newHistory;
      });
    }
  }, [timestamp]);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history, input]);

  useEffect(() => {
    if (initialCommand) {
      setInput(initialCommand);
    }
  }, [initialCommand]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const cmd = input.toUpperCase().trim();
    setHistory(prev => [...prev, { type: 'in', text: cmd }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:5000/api/sabre/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd })
      });
      const data = await res.json();
      
      if (data.success) {
        setHistory(prev => [...prev, ...data.response.split('\n').map(r => ({ type: 'out', text: r }))]);
        onCommandExecuted(cmd, data.response);
      } else {
        setHistory(prev => [...prev, { type: 'out', text: `ERROR: ${data.error}` }]);
      }
    } catch (err) {
      setHistory(prev => [...prev, { type: 'out', text: 'CONNECTION FAILED' }]);
    }
    
    setLoading(false);
    if (inputRef.current) inputRef.current.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-0 rounded-md shadow-md h-full w-full">
      <div
        className="scanlines relative flex min-h-0 flex-1 flex-col"
        style={{
          background: 'radial-gradient(120% 100% at 50% 0%, #161206 0%, #0d0d0d 55%)',
        }}
        onClick={() => inputRef.current && inputRef.current.focus()}
      >
        {/* header */}
        <div
          className="flex items-center justify-between border-b px-4 py-2.5 font-mono"
          style={{ borderColor: 'var(--terminal-line)' }}
        >
          <span className="phosphor flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-terminal-foreground">
            <TerminalSquare className="size-3.5" /> Sabre interact
          </span>
          <span className="phosphor text-[10px] uppercase tracking-[0.18em] text-terminal-foreground">
            PCC 8X9K
          </span>
        </div>

        {/* output */}
        <div className="terminal-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3 font-mono text-[13px] leading-relaxed">
          {history.map((l, i) => (
            <div
              key={i}
              className={
                l.type === 'in'
                  ? 'phosphor text-terminal-foreground whitespace-pre-wrap'
                  : l.type === 'dim'
                    ? 'text-terminal-dim whitespace-pre-wrap'
                    : 'phosphor text-terminal-foreground/90 whitespace-pre-wrap'
              }
              data-selectable
            >
              {l.type === 'in' ? '» ' : '  '}
              {l.text}
            </div>
          ))}
          {loading && <div className="text-terminal-dim mt-2">WORKING...</div>}
          <div ref={terminalEndRef} />
        </div>

        {/* input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t px-4 py-3 font-mono"
          style={{ borderColor: 'var(--terminal-line)' }}
        >
          <span className="phosphor text-terminal-foreground">»</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            disabled={loading}
            placeholder="ENTER COMMAND"
            autoFocus
            spellCheck={false}
            className="phosphor flex-1 bg-transparent text-[13px] uppercase tracking-wide text-terminal-foreground caret-[#ffb000] outline-none placeholder:text-terminal-dim placeholder:tracking-normal"
          />
        </form>
      </div>
    </div>
  );
}
