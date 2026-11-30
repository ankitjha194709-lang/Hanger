import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Terminal, CheckSquare, Square } from 'lucide-react';
import SabreTerminal from './SabreTerminal';
import ConfirmationGate from './ConfirmationGate';

const STEPS = [
 'Sell & Price', 'Add Passengers', 'Add Contact', 'SSR Entries', 
 'Seat Selection', 'Fare & Payment', 'Ticketing', 'Queue & Finalize'
];

const PRE_TICKETING_CHECKLIST = [
 { id: 'fare_entry', label: 'Fare entry done for each passenger type' },
 { id: 'payment', label: 'Payment entry completed' },
 { id: 'ssr', label: 'SSR entries added' },
 { id: 'contact', label: 'CTCE/CTCM contact fields filled' },
 { id: 'time_limit', label: 'Time limit set' },
 { id: 'verify_itinerary', label: 'Full itinerary verified using *A' },
 { id: 'terms', label: 'Terms and conditions added' },
 { id: 'remarks', label: 'Miscellaneous remarks added (*MY)' },
 { id: 'ticket_check', label: 'Check ticket number (*T) after issue' },
 { id: 'passport_match', label: 'Passenger name matches passport exactly' },
 { id: 'passport_valid', label: 'Passport valid for at least 6 months' }
];

export default function SabreBookingPanel({ fare, customerContext, onConfirmBooking }) {
 const [currentStep, setCurrentStep] = useState(0);
 const [checklist, setChecklist] = useState(
 PRE_TICKETING_CHECKLIST.reduce((acc, item) => ({ ...acc, [item.id]: false }), {})
 );
 const [terminalCommand, setTerminalCommand] = useState('');
 
 // Layer 8: Confirmation Gate State
 const [showGate, setShowGate] = useState(false);
 const [gateData, setGateData] = useState(null);

 const allChecked = Object.values(checklist).every(v => v);

 useEffect(() => {
 if (fare && currentStep === 0) {
 const dateStr = fare.departureTime ? '15JUL' : '15JUL';
 const origin = fare.route ? fare.route.split(' - ')[0] : 'SYD';
 const dest = fare.route ? fare.route.split(' - ')[1] : 'DEL';
 const classCode = fare.class === 'Economy' ? 'Y' : 'J';
 setTerminalCommand(`0B1 ${classCode}${dateStr}${origin}${dest}1`);
 }
 }, [fare, currentStep]);

 const handleToggleChecklist = (id) => {
 setChecklist(prev => ({ ...prev, [id]: !prev[id] }));
 };

 const nextStep = () => {
 if (currentStep < STEPS.length - 1) {
 setCurrentStep(curr => curr + 1);
 setTerminalCommand('');
 }
 };

 const handleConfirmClick = async () => {
 try {
 // Call backend to register the rollback window
 const response = await fetch('http://localhost:5000/api/bookings/confirm', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ pnr: 'AJK99X', customerData: customerContext }),
 credentials: 'include'
 });
 const data = await response.json();
 
 if (data.success) {
 setGateData({ pnr: data.pnr, timeoutMs: data.timeoutMs });
 setShowGate(true);
 }
 } catch (err) {
 console.error("Failed to register booking", err);
 }
 };

 const handleGateCancel = (pnr) => {
 setShowGate(false);
 console.log(`Rollback complete for ${pnr}`);
 // Optionally reset UI state here
 };

 const handleGateComplete = (pnr) => {
 setShowGate(false);
 onConfirmBooking(fare); // Actually finalize the booking in the UI
 };

 const getSmartGuideForStep = () => {
 const lastName = customerContext ? customerContext.name.split(' ').pop().toUpperCase() : 'DOE';
 const firstName = customerContext ? customerContext.name.split(' ')[0].toUpperCase() : 'JOHN';
 const phone = customerContext ? customerContext.phone.replace(/[^0-9]/g, '') : '61412345678';
 const email = customerContext ? customerContext.email.replace('@', '..') : 'TEST..EMAIL.COM';
 
 switch (currentStep) {
 case 0:
 return [
 { cmd: 'SELL N SAVE (select from Air Shopping)', desc: 'Sell the flight from availability.' },
 { cmd: 'PQD-ALL', desc: 'Price all options.' }
 ];
 case 1:
 return [
 { cmd: `-SEN/${lastName} ${firstName} MR`, desc: 'Add Adult Passenger' },
 { cmd: `3CHLD/10MAY18`, desc: 'Child age entry' }
 ];
 case 2:
 return [
 { cmd: `9MEL${phone}`, desc: 'Add Customer Phone' },
 { cmd: `9SOURCE-IB`, desc: 'Lead source' },
 { cmd: `PE¥${email}¥`, desc: 'Add Customer Email' },
 { cmd: `7TAW/AJK`, desc: 'Ticketing Agent Code' },
 { cmd: `6AJK$ER`, desc: 'Save with Agent Sign' }
 ];
 case 3:
 return [
 { cmd: '3AVML-1.1', desc: 'Adult Vegetarian Meal (Example)' },
 { cmd: 'Rest whatever required', desc: 'Toggle preferences based on profile' }
 ];
 case 4:
 return [
 { cmd: '4G1*', desc: 'To select seats if seat map is opening' },
 { cmd: '6AJK$ER → IR', desc: 'Save after seat selection' }
 ];
 case 5:
 return [
 { cmd: `5F¥ADT BASE ${fare.price} TAX 150 FSMUP 0 MUP 0 TOT ${fare.price + 150}`, desc: 'Fare entry for ADT' },
 { cmd: `3CTCM/${phone}-1.1`, desc: 'CTCM phone contact' },
 { cmd: `3CTCE/${email}-1.1`, desc: 'CTCE email contact (use .. for @)' },
 { cmd: 'PAYMENT ENTRY: 5P¥PAID AUD 1100 THR BT OR CC', desc: 'Payment confirmation' }
 ];
 case 6:
 return [
 { cmd: 'WPNCB → PQ → SAVE → (6AJK$ER) → IR', desc: 'Pricing & save sequence' },
 { cmd: 'TERMS AND CONDITIONS + PROFILE', desc: 'Reminder to add T&Cs' }
 ];
 case 7:
 return [
 { cmd: 'EMR', desc: 'Send email to passenger and get confirmation' },
 { cmd: 'QP/10/11', desc: 'Place PNR on Queue' }
 ];
 default:
 return [];
 }
 };

 return (
 <div className="h-full flex flex-col bg-[#0A0A0B] border-l border-[#bf5d35]/20 rounded-r-2xl overflow-hidden relative">
 
 {showGate && gateData && (
 <ConfirmationGate 
 pnr={gateData.pnr} 
 timeoutMs={gateData.timeoutMs}
 onCancel={handleGateCancel}
 onComplete={handleGateComplete}
 />
 )}

 {/* Top Step Indicator */}
 <div className="bg-[#012128]/40 backdrop-blur-xl p-4 border-b border-[#bf5d35]/20 flex justify-between items-center overflow-x-auto custom-scrollbar">
 {STEPS.map((step, idx) => (
 <div key={idx} className="flex items-center">
 <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${idx === currentStep ? 'bg-blue-600 text-white' : idx < currentStep ? 'bg-green-500 text-white' : 'bg-white/10 text-gray-500'}`}>
 {idx < currentStep ? <CheckCircle size={14} /> : idx + 1}
 </div>
 <span className={`ml-2 text-xs font-semibold whitespace-nowrap ${idx === currentStep ? 'text-white' : idx < currentStep ? 'text-gray-300' : 'text-gray-600'}`}>
 {step}
 </span>
 {idx < STEPS.length - 1 && <div className="w-8 h-[1px] bg-white/10 mx-2"></div>}
 </div>
 ))}
 </div>

 {/* Main Split: Terminal (Top) / Guide & Checklist (Bottom) */}
 <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
 
 {/* Terminal Area */}
 <div className="flex-1 min-h-[300px]">
 <SabreTerminal initialCommand={terminalCommand} onCommandExecuted={(cmd, res) => {
 // Optional: logic to automatically advance steps based on commands
 }} />
 </div>

 {/* Bottom Area: Guide & Checklist Grid */}
 <div className="h-[350px] flex gap-4">
 
 {/* Smart Command Guide */}
 <div className="flex-1 bg-[#012128]/40 backdrop-blur-xl border border-[#bf5d35]/20 rounded-xl p-4 overflow-y-auto custom-scrollbar">
 <div className="flex justify-between items-center mb-3">
 <h3 className="text-sm font-bold text-blue-400 flex items-center gap-2">
 <Terminal size={16} /> Smart Command Guide
 </h3>
 <button onClick={nextStep} className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded">Next Step &rarr;</button>
 </div>
 <div className="space-y-3">
 {getSmartGuideForStep().map((guide, i) => (
 <div key={i} className="bg-black/50 border border-gray-800 rounded p-3 cursor-pointer hover:border-blue-500/50"onClick={() => setTerminalCommand(guide.cmd)}>
 <p className="text-[#00ff00] font-mono text-xs mb-1">{guide.cmd}</p>
 <p className="text-xs text-gray-400">{guide.desc}</p>
 </div>
 ))}
 </div>
 <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded text-xs text-yellow-400 flex items-start gap-2">
 <AlertCircle size={14} className="flex-shrink-0 mt-0.5"/>
 <p><strong>Mandatory PNR Checks:</strong> VL (Void limit), ATR (After ticketing reissue), on-board meal, seat selection, and web-purchased fare rules.</p>
 </div>
 </div>

 {/* Pre-Ticketing Checklist */}
 <div className="flex-1 bg-[#012128]/40 backdrop-blur-xl border border-[#bf5d35]/20 rounded-xl p-4 overflow-y-auto custom-scrollbar flex flex-col">
 <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
 <CheckSquare size={16} className="text-green-400"/> Pre-Ticketing Checklist
 </h3>
 <div className="space-y-2 flex-1">
 {PRE_TICKETING_CHECKLIST.map((item) => (
 <label key={item.id} className="flex items-center gap-2 cursor-pointer group">
 <div onClick={() => handleToggleChecklist(item.id)}>
 {checklist[item.id] ? <CheckSquare size={16} className="text-green-500"/> : <Square size={16} className="text-gray-500 group-hover:text-gray-300"/>}
 </div>
 <span className={`text-xs ${checklist[item.id] ? 'text-gray-400 line-through' : 'text-gray-300'}`}>{item.label}</span>
 </label>
 ))}
 </div>
 
 <button 
 disabled={!allChecked} 
 onClick={handleConfirmClick}
 className={`mt-4 w-full py-3 rounded-xl font-bold text-sm transition-all ${allChecked ? 'bg-green-600 hover:bg-green-500 text-white shadow-[0_0_15px_rgba(22,163,74,0.4)]' : 'bg-[#012128]/40 backdrop-blur-xl text-gray-500 cursor-not-allowed'}`}
 >
 Confirm Booking & Save PNR
 </button>
 </div>

 </div>
 </div>
 </div>
 );
}
