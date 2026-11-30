import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MetricBoard } from '../components/hanger/metric-board';
import { LeadsInbox } from '../components/hanger/leads-inbox';
import { FareCompare } from '../components/hanger/fare-compare';
import { SectionTitle } from '../components/hanger/ui';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const leadsInboxRef = useRef(null);
  
  const [selectedRoute, setSelectedRoute] = useState({ from: 'SYD', to: 'DEL' });
  
  const [stats, setStats] = useState({
    revenue: 0,
    activeBookings: 0,
    newLeads: 0,
    unreadMessages: 0,
    chartData: [],
    recentActivity: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (location.state?.focusLeads && leadsInboxRef.current) {
      leadsInboxRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.state]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/dashboard/stats', {
          credentials: 'include'
        });
        const data = await res.json();
        
        if (res.ok && !data.error) {
          setStats(data);
        } else {
          console.error("Dashboard stats error:", data.error);
        }
      } catch (err) {
        console.error("Failed to fetch dashboard stats", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <video src="/loading.webm" autoPlay loop muted playsInline className="w-24 h-24 object-contain opacity-80" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6">
      {/* live departure board */}
      <MetricBoard
        initialBookings={stats.activeBookings || 12}
        initialRevenue={stats.revenue || 48200}
        initialLeads={stats.newLeads || 8}
        winRate={32}
      />

      {/* main grid: leads inbox + fare comparison */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <section className="min-w-0" ref={leadsInboxRef}>
          <SectionTitle hint={`${stats.newLeads} new leads`} className="mb-3">
            Leads &amp; inbox
          </SectionTitle>
          <LeadsInbox onSelect={(lead) => {
            const [from, to] = lead.route.split(' - ');
            setSelectedRoute({ from, to });
          }} />
        </section>

        <section className="min-h-[520px]">
          <FareCompare from={selectedRoute.from} to={selectedRoute.to} />
        </section>
      </div>
    </div>
  );
}
