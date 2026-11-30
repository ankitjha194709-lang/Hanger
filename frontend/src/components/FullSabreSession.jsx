import React, { useState } from 'react';
import { X, HelpCircle, Save, User } from 'lucide-react';
import SabreTerminal from './SabreTerminal';

export default function FullSabreSession({ customerContext, route, date, passengers, onClose, onSaveFare }) {
 const [showHelp, setShowHelp] = useState(false);
 const [showSaveModal, setShowSaveModal] = useState(false);

 // Modal form state
 const [airline, setAirline] = useState('Air India');
 const [flightNum, setFlightNum] = useState('AI301');
 const [price, setPrice] = useState('950');
 const [pclass, setPClass] = useState('Economy');

 const handleConfirmSave = (e) => {
 e.preventDefault();
 const fare = {
 id: `manual_${Date.now()}`,
 airline: airline,
 airlineCode: airline.substring(0, 2).toUpperCase(),
 flightNumber: flightNum,
 source: 'Sabre',
 price: parseFloat(price),
 stops: 0,
 duration: 'Unknown',
 layover: 'Direct',
 departureTime: '00:00',
 arrivalTime: '00:00',
 class: pclass,
 route: route || 'SYD - DEL'
 };
 onSaveFare(fare);
 };

 const cheatSheet = [
 { cmd: '1SYDEL15JUL', desc: 'Availability (Day/Origin/Dest/Date)' },
 { cmd: 'WPNI', desc: 'Price Itinerary (Lowest Fare)' },
 { cmd: 'PQ', desc: 'Price Quote Display' },
 { cmd: 'FD', desc: 'Fare Display' },
 { cmd: '0B1 Y15JULZDELNYC2', desc: 'Sell Segment' },
 { cmd: '*A', desc: 'Display Entire Itinerary' },
 { cmd: 'IR', desc: 'Ignore and Retrieve' },
 ];

 return (
 <div className="fixed inset-0 z-50 bg-black flex flex-col animate-fade-in">
 {/* Top Toolbar */}
 <div className="h-12 bg-gray-900 border-b border-gray-700 flex items-center justify-between px-4">
 <div className="flex items-center text-gray-300 text-sm font-medium gap-2">
 <User size={16} className="text-blue-400"/>
 <span>Searching for:</span>
 <span className="text-white font-bold">{customerContext?.name || 'Manual Entry'}</span>
 <span className="text-gray-500 mx-2">•</span>
 <span>{route || 'Any Route'}</span>
 <span className="text-gray-500 mx-2">•</span>
 <span>{date || 'Any Date'}</span>
 <span className="text-gray-500 mx-2">•</span>
 <span>{passengers} pax</span>
 </div>
 
 <div className="flex items-center gap-3">
 <button 
 onClick={() => setShowHelp(!showHelp)}
 className="flex items-center gap-2 text-gray-400 hover:text-white px-3 py-1.5 rounded transition-colors text-sm font-medium"
 >
 <HelpCircle size={16} /> Help
 </button>
 <button 
 onClick={() => setShowSaveModal(true)}
 className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded text-sm font-bold transition-colors"
 >
 <Save size={16} /> Save Selected Fare
 </button>
 <div className="w-px h-6 bg-gray-700 mx-1"></div>
 <button 
 onClick={onClose}
 className="flex items-center justify-center w-8 h-8 rounded text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
 title="Close Sabre Session"
 >
 <X size={20} />
 </button>
 </div>
 </div>

 {/* Main Content Area */}
 <div className="flex-1 relative flex">
 {/* Terminal */}
 <div className="flex-1 p-2 bg-[#050505]">
 <SabreTerminal />
 </div>

 {/* Cheat Sheet Drawer */}
 {showHelp && (
 <div className="w-80 bg-gray-900 border-l border-gray-700 p-4 overflow-y-auto custom-scrollbar animate-slide-in-right">
 <div className="flex items-center justify-between mb-4">
 <h3 className="text-white font-bold text-sm">Sabre Command Cheat Sheet</h3>
 <button onClick={() => setShowHelp(false)} className="text-gray-400 hover:text-white">
 <X size={16} />
 </button>
 </div>
 <div className="space-y-4">
 {cheatSheet.map((item, i) => (
 <div key={i} className="border-b border-gray-800 pb-2">
 <div className="font-mono text-[#00ff00] text-sm mb-1">{item.cmd}</div>
 <div className="text-gray-400 text-xs">{item.desc}</div>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Save Fare Modal */}
 {showSaveModal && (
 <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
 <div className="bg-gray-900 border border-gray-700 rounded-2xl w-[400px] shadow-2xl p-6">
 <div className="flex justify-between items-center mb-6">
 <h2 className="text-xl font-bold text-white">Save Manual Fare</h2>
 <button onClick={() => setShowSaveModal(false)} className="text-gray-400 hover:text-white">
 <X size={20} />
 </button>
 </div>
 <form onSubmit={handleConfirmSave} className="space-y-4">
 <div>
 <label className="block text-xs font-semibold text-gray-400 mb-1">Airline Name</label>
 <input type="text"value={airline} onChange={e=>setAirline(e.target.value)} required className="w-full bg-black border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 outline-none"/>
 </div>
 <div>
 <label className="block text-xs font-semibold text-gray-400 mb-1">Flight Number</label>
 <input type="text"value={flightNum} onChange={e=>setFlightNum(e.target.value)} required className="w-full bg-black border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 outline-none uppercase"/>
 </div>
 <div>
 <label className="block text-xs font-semibold text-gray-400 mb-1">Class of Service</label>
 <input type="text"value={pclass} onChange={e=>setPClass(e.target.value)} required className="w-full bg-black border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 outline-none"/>
 </div>
 <div>
 <label className="block text-xs font-semibold text-gray-400 mb-1">Price per Pax (AUD)</label>
 <input type="number"value={price} onChange={e=>setPrice(e.target.value)} required className="w-full bg-black border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 outline-none"/>
 </div>
 <button type="submit"className="w-full mt-4 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded transition-colors">
 Confirm & Continue to Booking
 </button>
 </form>
 </div>
 </div>
 )}
 </div>
 </div>
 );
}
