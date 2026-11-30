import React, { createContext, useState, useContext, useEffect } from 'react';
import { Phone, MicOff, Pause, PhoneOff, User, Mic, Play, Sparkles, Download } from 'lucide-react';
import { useAuth } from './AuthContext';

const VoipContext = createContext();

export const useVoip = () => useContext(VoipContext);

export const VoipProvider = ({ children }) => {
 const [activeCall, setActiveCall] = useState(null); // { customerId, customerName, phone }
 const [callDuration, setCallDuration] = useState(0);
 const [isMuted, setIsMuted] = useState(false);
 const [isHold, setIsHold] = useState(false);
 
 // Call Summary Modal State
 const [showSummary, setShowSummary] = useState(false);
 const [callNotes, setCallNotes] = useState('');
 const [aiSummary, setAiSummary] = useState('');
 const [isGenerating, setIsGenerating] = useState(false);

 const { user } = useAuth();

 // Timer
 useEffect(() => {
 let interval;
 if (activeCall && !showSummary) {
 interval = setInterval(() => {
 setCallDuration(prev => prev + 1);
 }, 1000);
 }
 return () => clearInterval(interval);
 }, [activeCall, showSummary]);

 const initiateCall = (customerId, customerName, phone) => {
 setActiveCall({ customerId, customerName, phone });
 setCallDuration(0);
 setIsMuted(false);
 setIsHold(false);
 setShowSummary(false);
 setCallNotes('');
 setAiSummary('');
 };

 const endCall = () => {
 setShowSummary(true);
 };

 const formatTime = (seconds) => {
 const m = Math.floor(seconds / 60).toString().padStart(2, '0');
 const s = (seconds % 60).toString().padStart(2, '0');
 return `${m}:${s}`;
 };

 const generateSummary = async () => {
 if (!callNotes.trim()) return;
 setIsGenerating(true);
 try {
 const res = await fetch('http://localhost:5000/api/voip/summary', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ notes: callNotes })
 });
 const data = await res.json();
 if (data.success) {
 setAiSummary(data.summary);
 }
 } catch (err) {
 console.error(err);
 }
 setIsGenerating(false);
 };

 const saveCallLog = async () => {
 try {
 await fetch('http://localhost:5000/api/voip/log', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({
 customerId: activeCall.customerId,
 duration: formatTime(callDuration),
 notes: callNotes,
 summary: aiSummary || 'No AI summary generated.',
 agentName: user?.name
 })
 });
 } catch (err) {
 console.error("Failed to save call log");
 }
 // Clean up
 setActiveCall(null);
 setShowSummary(false);
 };

 const downloadMockRecording = () => {
 // Generate a mock text file as a"recording transcript"to simulate the download
 const content = `Mock VoIP Recording Transcript\nCustomer: ${activeCall?.customerName}\nDuration: ${formatTime(callDuration)}\n\n(Audio data omitted in DEMO_MODE. In live mode, this would be an MP3 file.)`;
 const blob = new Blob([content], { type: 'text/plain' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = `recording_${activeCall?.phone}_${Date.now()}.txt`;
 a.click();
 URL.revokeObjectURL(url);
 };

 return (
 <VoipContext.Provider value={{ initiateCall }}>
 {children}
  {/* Active Call Toolbar */}
  {activeCall && !showSummary && (
  <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-card/90 backdrop-blur-xl border border-border rounded-full px-8 py-3 flex items-center gap-8 shadow-2xl z-50 animate-fade-in-up">
  
  <div className="flex flex-col">
  <span className="text-foreground font-bold">{activeCall.customerName}</span>
  <span className="text-xs text-primary font-mono font-medium">{formatTime(callDuration)}</span>
  </div>

  <div className="flex items-center gap-3">
  <button onClick={() => setIsMuted(!isMuted)} className={`p-3 rounded-full transition-colors ${isMuted ? 'bg-destructive/20 text-destructive' : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'}`}>
  {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
  </button>
  <button onClick={() => setIsHold(!isHold)} className={`p-3 rounded-full transition-colors ${isHold ? 'bg-yellow-500/20 text-yellow-500' : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'}`}>
  {isHold ? <Play size={20} /> : <Pause size={20} />}
  </button>
  <button onClick={endCall} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground p-3 rounded-full transition-colors shadow-lg">
  <PhoneOff size={20} />
  </button>
  </div>

  <div className="pl-6 border-l border-border">
  <span className="bg-muted text-muted-foreground text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 border border-border">
  <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse"></span>
  Demo Mode
  </span>
  </div>
  </div>
  )}
  {/* Call Summary Modal */}
  {showSummary && (
  <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] animate-in fade-in p-4">
  <div className="bg-card border border-border rounded-2xl w-full max-w-[600px] shadow-2xl flex flex-col max-h-[90vh]">
  <div className="px-6 py-5 border-b border-border bg-muted/30">
  <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
  <Phone size={20} className="text-primary"/>
  Call Summary
  </h3>
  <p className="text-sm text-muted-foreground mt-1">Log details for your call with {activeCall?.customerName} ({formatTime(callDuration)})</p>
  </div>
  
  <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
  <div>
  <label className="block text-xs font-semibold text-foreground uppercase tracking-wider mb-2">Agent Notes</label>
  <textarea 
  value={callNotes}
  onChange={e => setCallNotes(e.target.value)}
  className="w-full h-32 bg-background border border-border rounded-xl p-4 text-sm text-foreground outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 resize-none custom-scrollbar"
  placeholder="Type rough notes from the call..."
  ></textarea>
  </div>

  {/* AI Summary Section */}
  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
  <div className="flex justify-between items-center mb-3">
  <h4 className="text-sm font-semibold text-primary flex items-center gap-1.5">
  <Sparkles size={16} /> AI Condensed Summary
  </h4>
  <button 
  onClick={generateSummary}
  disabled={isGenerating || !callNotes.trim()}
  className="text-xs bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-1.5 rounded-lg disabled:opacity-50 transition-colors shadow-sm"
  >
  {isGenerating ? 'Generating...' : 'Generate from Notes'}
  </button>
  </div>
  {aiSummary ? (
  <p className="text-sm text-foreground bg-background p-3 rounded-lg border border-border">{aiSummary}</p>
  ) : (
  <p className="text-sm text-muted-foreground italic">Generate an AI summary to save time reading long notes.</p>
  )}
  </div>

  {/* Call Recording Download (Mock) */}
  <div className="flex items-center justify-between bg-muted/30 border border-border p-4 rounded-xl">
  <div>
  <h4 className="text-sm font-semibold text-foreground">Call Recording</h4>
  <p className="text-xs text-muted-foreground mt-0.5">Audio captured securely.</p>
  </div>
  <button onClick={downloadMockRecording} className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded-lg transition-colors font-medium">
  <Download size={16} /> Download
  </button>
  </div>
  </div>

  <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-end gap-3 shrink-0">
  <button onClick={() => { setActiveCall(null); setShowSummary(false); }} className="px-5 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted border border-transparent transition-colors">
  Discard Log
  </button>
  <button onClick={saveCallLog} disabled={!callNotes.trim()} className="px-5 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm">
  Save to CRM
  </button>
  </div>
  </div>
  </div>
  )}
 </VoipContext.Provider>
 );
};
