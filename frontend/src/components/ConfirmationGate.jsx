import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, XCircle, CheckCircle } from 'lucide-react';

export default function ConfirmationGate({ pnr, timeoutMs, onCancel, onComplete }) {
 const [timeLeft, setTimeLeft] = useState(timeoutMs || 30 * 60 * 1000);

 useEffect(() => {
 if (timeLeft <= 0) {
 onComplete(pnr);
 return;
 }

 const interval = setInterval(() => {
 setTimeLeft(prev => prev - 1000);
 }, 1000);

 return () => clearInterval(interval);
 }, [timeLeft, onComplete, pnr]);

 const handleCancel = async () => {
 try {
 const response = await fetch('http://localhost:5000/api/bookings/cancel', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ pnr }),
 credentials: 'include'
 });
 
 if (response.ok) {
 onCancel(pnr);
 } else {
 console.error("Failed to cancel on backend");
 }
 } catch (err) {
 console.error("Network error during cancellation", err);
 }
 };

 const formatTime = (ms) => {
 if (ms < 0) ms = 0;
 const minutes = Math.floor(ms / 60000);
 const seconds = Math.floor((ms % 60000) / 1000);
 return `${minutes}:${seconds.toString().padStart(2, '0')}`;
 };

 return (
 <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 animate-fade-in">
 <div className="bg-[#111111] border border-red-500/30 rounded-2xl p-8 max-w-md w-full shadow-[0_0_50px_rgba(239,68,68,0.15)] animate-slide-up relative overflow-hidden">
 
 {/* Layer 8: Duplicate Warning */}
 <div className="absolute top-0 left-0 w-full bg-red-500/20 text-red-400 py-2 px-4 text-xs font-bold flex items-center justify-center gap-2 uppercase tracking-widest border-b border-red-500/30">
 <AlertTriangle size={14} /> Duplicate Detection Active
 </div>

 <div className="mt-8 text-center">
 <Clock className="w-16 h-16 text-yellow-500 mx-auto mb-4 animate-pulse"/>
 <h2 className="text-2xl font-black text-white mb-2">Booking Pending...</h2>
 <p className="text-gray-400 text-sm mb-6">
 PNR <span className="text-yellow-400 font-mono font-bold">{pnr}</span> has been staged. 
 You have a cancellation window before this booking is finalized with Sabre.
 </p>

 <div className="bg-black/50 border border-[#bf5d35]/20 rounded-xl p-4 mb-8">
 <p className="text-xs text-gray-500 uppercase tracking-widest mb-1 font-semibold">Time Remaining to Cancel</p>
 <p className="text-4xl font-black text-white tabular-nums tracking-tighter">
 {formatTime(timeLeft)}
 </p>
 <p className="text-[10px] text-gray-500 mt-2">* Timer is bound by Midnight Truncation Rule</p>
 </div>

 <div className="flex gap-4">
 <button 
 onClick={handleCancel}
 className="flex-1 bg-[#012128]/40 backdrop-blur-xl border border-[#bf5d35]/20 hover:bg-red-500/20 hover:border-red-500/50 hover:text-red-400 text-gray-300 py-3 rounded-xl font-bold transition-all flex justify-center items-center gap-2"
 >
 <XCircle size={18} /> Rollback Now
 </button>
 <button 
 onClick={() => onComplete(pnr)}
 className="flex-1 bg-green-600 hover:bg-green-500 text-white py-3 rounded-xl font-bold transition-all flex justify-center items-center gap-2 shadow-[0_0_15px_rgba(22,163,74,0.4)]"
 >
 <CheckCircle size={18} /> Confirm Now
 </button>
 </div>
 </div>
 </div>
 </div>
 );
}
