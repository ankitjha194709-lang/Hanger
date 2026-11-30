import React, { useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, Users, Delete } from 'lucide-react';
import { TicketCard, MonoLabel } from '../components/hanger/ui';

export default function Calling() {
  const [dialNumber, setDialNumber] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState('00:00');

  const handleDial = (num) => {
    setDialNumber(prev => prev + num);
  };

  const handleCall = () => {
    if (dialNumber.length > 0) {
      setIsCalling(true);
      // Mock call duration timer would go here
    }
  };

  const handleHangup = () => {
    setIsCalling(false);
    setDialNumber('');
    setIsMuted(false);
  };

  return (
    <div className="h-full flex flex-col items-center justify-center bg-muted/20">
      <div className="mb-8 text-center">
        <MonoLabel>Communications</MonoLabel>
        <h2 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground flex items-center justify-center gap-3">
          <Phone className="text-primary" size={28}/>
          VoIP Dialer
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">Connect with your clients instantly.</p>
      </div>

      <TicketCard className="p-8 w-[350px] relative overflow-hidden shadow-sm">
        
        {/* Active Call UI */}
        {isCalling ? (
          <div className="flex flex-col items-center animate-fade-in">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4 relative">
              <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping"></div>
              <Users className="text-primary" size={24} />
            </div>
            <h3 className="font-display text-2xl font-bold tracking-tight text-foreground mb-1">{dialNumber}</h3>
            <p className="text-success text-[10px] font-bold uppercase tracking-wider mb-8">Connected • {callDuration}</p>
            
            <div className="flex items-center gap-6 mb-8">
              <button 
                onClick={() => setIsMuted(!isMuted)} 
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isMuted ? 'bg-red-100 text-red-600 border border-red-200' : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted'}`}
              >
                {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              <button className="w-12 h-12 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors">
                <Volume2 size={20} />
              </button>
            </div>
            
            <button 
              onClick={handleHangup}
              className="w-14 h-14 bg-[#C8102E] hover:bg-[#a00c24] shadow-sm rounded-full flex items-center justify-center text-white transition-colors"
            >
              <PhoneOff size={24} />
            </button>
          </div>
        ) : (
          /* Dialpad UI */
          <div className="flex flex-col items-center animate-fade-in">
            <div className="w-full bg-muted border border-border rounded-md h-14 mb-6 flex items-center justify-between px-4">
              <span className="text-foreground text-xl font-mono tracking-widest">{dialNumber || '...'}</span>
              {dialNumber && (
                <button onClick={() => setDialNumber(prev => prev.slice(0, -1))} className="text-muted-foreground hover:text-foreground">
                  <Delete size={18} />
                </button>
              )}
            </div>
            
            <div className="grid grid-cols-3 gap-3 mb-6 w-full">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(num => (
                <button 
                  key={num}
                  onClick={() => handleDial(num)}
                  className="h-14 rounded-full bg-card hover:bg-muted border border-border text-lg font-semibold text-foreground transition-colors active:scale-95 shadow-sm"
                >
                  {num}
                </button>
              ))}
            </div>
            
            <button 
              onClick={handleCall}
              disabled={!dialNumber}
              className={`w-14 h-14 rounded-full flex items-center justify-center text-white transition-all shadow-sm ${
                dialNumber ? 'bg-primary hover:bg-primary/90' : 'bg-muted border border-border cursor-not-allowed opacity-50 text-muted-foreground'
              }`}
            >
              <Phone size={24} className={dialNumber ? "text-white" : ""} />
            </button>
          </div>
        )}
      </TicketCard>
    </div>
  );
}
