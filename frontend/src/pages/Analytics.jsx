import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { Download, Filter, TrendingUp, DollarSign, Calendar, Users, Database, ChevronDown } from 'lucide-react';
import { TicketCard, Button, MonoLabel, SectionTitle } from '../components/hanger/ui';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [agentFilter, setAgentFilter] = useState('All');
  const [dateRange, setDateRange] = useState('6M');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const agents = ['All Agents', 'Rahul Das', 'Hani Das'];

  useEffect(() => {
    fetchAnalytics();
  }, [agentFilter, dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/analytics?agentName=${agentFilter}&range=${dateRange}`);
      const json = await res.json();
      if (json && json.kpis) {
        setData(json);
      } else {
        setData({ 
          kpis: { totalRevenue: 0, totalBookings: 0, avgMargin:"0%", conversionRate:"0%"}, 
          timelineData: [], 
          routeData: [], 
          agentData: [] 
        });
      }
      setLoading(false);
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (!data) return;
    
    const headers = ['Month', 'Revenue', 'Bookings'];
    const rows = data.timelineData.map(d => [d.name, d.revenue, d.bookings]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Hanger_Analytics_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const COLORS = ['#C8102E', '#FFB000', '#1C1B1A', '#8c8c8c', '#e6e6e6'];

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <video src="/loading.webm" autoPlay loop muted playsInline className="w-24 h-24 object-contain opacity-80" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 h-full flex flex-col overflow-y-auto custom-scrollbar pr-2 pb-6">
      
      <div className="bg-success/10 border border-success/20 rounded-md p-3 mb-6 flex items-center justify-center gap-2">
        <Database size={16} className="text-success"/>
        <span className="text-success font-medium text-[10px] uppercase tracking-wider">
          This is live data from your Supabase database — analytics will grow automatically as your team uses Hanger.
        </span>
      </div>

      <header className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <MonoLabel>Reporting</MonoLabel>
          <h2 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground flex items-center gap-3">
            <TrendingUp className="text-primary" size={28}/>
            Agency Analytics
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">Comprehensive reports on revenue, volume, and agent performance.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <div 
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 bg-card border border-border rounded-md px-4 py-2 cursor-pointer transition-colors"
            >
              <Filter size={16} className="text-primary"/>
              <span className="text-foreground text-sm font-semibold">{agentFilter === 'All' ? 'All Agents' : agentFilter}</span>
              <ChevronDown size={14} className={`text-muted-foreground transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </div>
            
            {dropdownOpen && (
              <div className="absolute top-full right-0 mt-2 w-48 bg-card border border-border rounded-md overflow-hidden shadow-lg z-50">
                {agents.map(agent => (
                  <div 
                    key={agent}
                    onClick={() => {
                      setAgentFilter(agent === 'All Agents' ? 'All' : agent);
                      setDropdownOpen(false);
                    }}
                    className={`px-4 py-2.5 text-sm cursor-pointer transition-colors font-semibold ${
                      (agent === 'All Agents' && agentFilter === 'All') || agent === agentFilter
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {agent}
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <Button variant="secondary" onClick={exportCSV} icon={<Download size={16} />}>
            Export CSV
          </Button>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <TicketCard className="p-5 pl-7">
          <MonoLabel className="mb-2 flex items-center gap-1.5"><DollarSign size={12} className="text-success"/> Total Revenue</MonoLabel>
          <div className="font-display text-2xl font-bold tracking-tight text-foreground">${data.kpis.totalRevenue.toLocaleString()}</div>
        </TicketCard>
        <TicketCard className="p-5 pl-7">
          <MonoLabel className="mb-2 flex items-center gap-1.5"><Calendar size={12} className="text-primary"/> Total Bookings</MonoLabel>
          <div className="font-display text-2xl font-bold tracking-tight text-foreground">{data.kpis.totalBookings}</div>
        </TicketCard>
        <TicketCard className="p-5 pl-7">
          <MonoLabel className="mb-2 flex items-center gap-1.5"><TrendingUp size={12} className="text-[#8b5cf6]"/> Avg Margin</MonoLabel>
          <div className="font-display text-2xl font-bold tracking-tight text-foreground">{data.kpis.avgMargin}</div>
        </TicketCard>
        <TicketCard className="p-5 pl-7">
          <MonoLabel className="mb-2 flex items-center gap-1.5"><Users size={12} className="text-phosphor"/> Conversion</MonoLabel>
          <div className="font-display text-2xl font-bold tracking-tight text-foreground">{data.kpis.conversionRate}</div>
        </TicketCard>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Revenue Timeline */}
        <TicketCard className="p-6">
          <SectionTitle className="mb-6">Revenue Timeline (6 Months)</SectionTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.timelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis dataKey="name" stroke="#8c8c8c" tick={{fill: '#8c8c8c', fontSize: 12}} axisLine={false} tickLine={false} />
                <YAxis stroke="#8c8c8c" tick={{fill: '#8c8c8c', fontSize: 12}} axisLine={false} tickLine={false} tickFormatter={v => `$${v/1000}k`} />
                <Tooltip contentStyle={{backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px', color: 'var(--foreground)'}} />
                <Line type="monotone" dataKey="revenue" stroke="#C8102E" strokeWidth={3} dot={{r: 4, fill: 'var(--card)', stroke: '#C8102E', strokeWidth: 2}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </TicketCard>

        {/* Booking Volume */}
        <TicketCard className="p-6">
          <SectionTitle className="mb-6">Booking Volume</SectionTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.timelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis dataKey="name" stroke="#8c8c8c" tick={{fill: '#8c8c8c', fontSize: 12}} axisLine={false} tickLine={false} />
                <YAxis stroke="#8c8c8c" tick={{fill: '#8c8c8c', fontSize: 12}} axisLine={false} tickLine={false} />
                <Tooltip cursor={{fill: '#0000000a'}} contentStyle={{backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px', color: 'var(--foreground)'}} />
                <Bar dataKey="bookings" fill="#FFB000" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TicketCard>

        {/* Top Routes */}
        <TicketCard className="p-6">
          <SectionTitle className="mb-6">Top Routes by Volume</SectionTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.routeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {data.routeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px', color: 'var(--foreground)'}} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '12px'}}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </TicketCard>

        {/* Agent Performance */}
        <TicketCard className="p-6">
          <SectionTitle className="mb-6">Agent Performance (Revenue)</SectionTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.agentData} layout="vertical" margin={{ top: 0, right: 0, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" horizontal={false} />
                <XAxis type="number" stroke="#8c8c8c" tick={{fill: '#8c8c8c', fontSize: 12}} axisLine={false} tickLine={false} tickFormatter={v => `$${v/1000}k`} />
                <YAxis type="category" dataKey="name" stroke="#8c8c8c" tick={{fill: '#8c8c8c', fontSize: 12}} axisLine={false} tickLine={false} />
                <Tooltip cursor={{fill: '#0000000a'}} contentStyle={{backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px', color: 'var(--foreground)'}} />
                <Bar dataKey="revenue" fill="#1C1B1A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TicketCard>

      </div>
    </div>
  );
}
