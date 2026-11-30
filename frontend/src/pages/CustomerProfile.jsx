import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, Mail, MapPin, Globe, CreditCard, Calendar, MessageSquare, Briefcase, FileText } from 'lucide-react';

export default function CustomerProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('bookings');

  useEffect(() => {
    fetch(`http://localhost:5000/api/customers/${id}`)
      .then(res => res.json())
      .then(data => {
        setProfile(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <video src="/loading.webm" autoPlay loop muted playsInline className="w-24 h-24 object-contain opacity-80" />
      </div>
    );
  }

  if (!profile || profile.error) {
    return <div className="text-red-400">Customer not found.</div>;
  }

  const totalSpent = profile.bookings.reduce((sum, b) => sum + b.price, 0);
  const avgValue = profile.bookings.length > 0 ? (totalSpent / profile.bookings.length).toFixed(0) : 0;
  const lastBooking = profile.bookings.length > 0 ? [...profile.bookings].sort((a,b) => new Date(b.booking_date) - new Date(a.booking_date))[0].booking_date : null;

  return (
    <div className="h-full flex flex-col pr-2 pb-6">
      {/* Top Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/customers" className="p-2 text-gray-400 hover:text-white bg-[#12151C] border border-white/5 hover:border-white/10 rounded-[var(--button-radius)] transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <img src={`https://ui-avatars.com/api/?name=${profile.name}&background=12151C&color=3B82F6&size=64`} alt={profile.name} className="w-12 h-12 rounded-full border border-white/5"/>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">{profile.name}</h2>
            <p className="text-gray-400 text-xs mt-0.5">Customer since {new Date(profile.created_at).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => navigate('/inbox', { state: { activeCustomer: profile.name } })}
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-[var(--button-radius)] text-sm font-semibold transition-colors flex items-center gap-2"
          >
            <MessageSquare size={16} /> WhatsApp
          </button>
          <button 
            onClick={() => navigate('/inbox', { state: { activeCustomer: profile.name } })}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-[var(--button-radius)] text-sm font-semibold transition-colors flex items-center gap-2"
          >
            <Mail size={16} /> Email
          </button>
          <button className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-[var(--button-radius)] text-sm font-semibold transition-colors flex items-center gap-2">
            <Briefcase size={16} /> New Booking
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Bookings', value: profile.bookings.length, icon: Briefcase },
          { label: 'Total Spent', value: `$${totalSpent.toLocaleString()}`, icon: CreditCard },
          { label: 'Avg Booking Value', value: `$${avgValue.toLocaleString()}`, icon: User },
          { label: 'Last Booking', value: lastBooking ? new Date(lastBooking).toLocaleDateString() : 'N/A', icon: Calendar }
        ].map((stat, i) => (
          <div key={i} className="bg-[#12151C] border border-white/5 rounded-[var(--card-radius)] p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-[var(--button-radius)] bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <stat.icon size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{stat.label}</p>
              <p className="text-lg font-bold text-gray-200">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Left Col: Personal Details */}
        <div className="w-full lg:w-[350px] shrink-0 bg-[#12151C] border border-white/5 rounded-[var(--card-radius)] p-6 overflow-y-auto custom-scrollbar">
          <h3 className="text-sm font-bold text-gray-200 mb-4 border-b border-white/5 pb-2">Personal Details</h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-gray-500 mt-1 shrink-0"/>
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Phone</p>
                <p className="text-sm text-gray-300 font-medium">{profile.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-gray-500 mt-1 shrink-0"/>
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Email</p>
                <p className="text-sm text-gray-300 font-medium">{profile.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MessageSquare className="w-4 h-4 text-gray-500 mt-1 shrink-0"/>
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">WhatsApp</p>
                <p className="text-sm text-gray-300 font-medium">{profile.whatsapp}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileText className="w-4 h-4 text-gray-500 mt-1 shrink-0"/>
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Passport Number</p>
                <p className="text-sm text-gray-300 font-medium">{profile.passport_number}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Globe className="w-4 h-4 text-gray-500 mt-1 shrink-0"/>
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Nationality</p>
                <p className="text-sm text-gray-300 font-medium">{profile.nationality}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-gray-500 mt-1 shrink-0"/>
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Date of Birth</p>
                <p className="text-sm text-gray-300 font-medium">{profile.dob}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-gray-500 mt-1 shrink-0"/>
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Home City</p>
                <p className="text-sm text-gray-300 font-medium">{profile.home_city}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Timelines */}
        <div className="flex-1 bg-[#12151C] border border-white/5 rounded-[var(--card-radius)] flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-white/5 px-4 bg-[#0B0E14]">
            <button 
              onClick={() => setActiveTab('bookings')} 
              className={`px-4 py-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${activeTab === 'bookings' ? 'border-blue-500 text-blue-500' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
              Booking History
            </button>
            <button 
              onClick={() => setActiveTab('conversations')} 
              className={`px-4 py-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${activeTab === 'conversations' ? 'border-blue-500 text-blue-500' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
              Conversations
            </button>
            <button 
              onClick={() => setActiveTab('quotes')} 
              className={`px-4 py-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${activeTab === 'quotes' ? 'border-blue-500 text-blue-500' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
              Quotes
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar relative bg-[#12151C]">
            <div className="absolute left-[39px] top-6 bottom-6 w-px bg-white/5"></div>
            
            {activeTab === 'bookings' && profile.bookings.map((b, i) => (
              <div key={b.id} className="relative pl-12 mb-6">
                <div className="absolute left-[35px] top-1.5 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-[#12151C]"></div>
                <div className="bg-[#0B0E14] border border-white/5 rounded-[var(--card-radius)] p-4 hover:border-white/10 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="font-bold text-sm text-gray-200">{b.route}</h4>
                    <span className="text-[10px] font-bold text-gray-500 uppercase">{new Date(b.booking_date).toLocaleDateString()}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs text-gray-400">
                    <p>Travel Date: <span className="text-gray-200 font-medium">{b.travel_date}</span></p>
                    <p>PNR: <span className="text-blue-500 font-mono font-medium">{b.pnr}</span></p>
                    <p>Passengers: <span className="text-gray-200 font-medium">{b.passengers}</span></p>
                    <p>Price: <span className="text-gray-200 font-medium">${b.price}</span></p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/5 text-[10px] text-gray-500 font-semibold uppercase">
                    Booked by Agent: <span className="text-gray-400">{b.agent_name}</span>
                  </div>
                </div>
              </div>
            ))}

            {activeTab === 'conversations' && profile.conversations.map((c, i) => (
              <div key={c.id} className="relative pl-12 mb-6">
                <div className={`absolute left-[35px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-[#12151C] ${c.type === 'WhatsApp' ? 'bg-green-500' : c.type === 'Email' ? 'bg-blue-500' : 'bg-purple-500'}`}></div>
                <div className="bg-[#0B0E14] border border-white/5 rounded-[var(--card-radius)] p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${c.type === 'WhatsApp' ? 'bg-green-500/10 text-green-500' : c.type === 'Email' ? 'bg-blue-500/10 text-blue-500' : 'bg-purple-500/10 text-purple-500'}`}>{c.type}</span>
                      <span className="text-xs text-gray-400 font-medium">{c.agent_name}</span>
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase">{new Date(c.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-gray-300 mt-3 leading-relaxed whitespace-pre-wrap">{c.message}</p>
                </div>
              </div>
            ))}

            {activeTab === 'quotes' && profile.quotes.map((q, i) => (
              <div key={q.id} className="relative pl-12 mb-6">
                <div className={`absolute left-[35px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-[#12151C] ${q.status === 'Accepted' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <div className="bg-[#0B0E14] border border-white/5 rounded-[var(--card-radius)] p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-sm text-gray-200 flex items-center gap-2">
                      {q.airline}
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${q.status === 'Accepted' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                        {q.status}
                      </span>
                    </h4>
                    <span className="text-[10px] font-bold text-gray-500 uppercase">{new Date(q.timestamp).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">Fare Quoted: <span className="text-gray-200 font-medium">${q.fare}</span></p>
                  <div className="mt-4 pt-3 border-t border-white/5 text-[10px] text-gray-500 font-semibold uppercase">
                    Sent by: <span className="text-gray-400">{q.agent_name}</span>
                  </div>
                </div>
              </div>
            ))}

            {((activeTab === 'bookings' && profile.bookings.length === 0) ||
              (activeTab === 'conversations' && profile.conversations.length === 0) ||
              (activeTab === 'quotes' && profile.quotes.length === 0)) && (
              <div className="text-center py-10 text-sm font-medium text-gray-500">No {activeTab} found for this customer.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
