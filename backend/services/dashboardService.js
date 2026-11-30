const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');

// Helper to safely read JSON
const readJson = (filename) => {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return [];
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return [];
  }
};

const getDashboardStats = async () => {
  let totalRevenue = 0;
  let activeBookings = 0;
  let newLeads = 0;
  let unreadMessages = 0;
  let recentActivity = [];
  
  const chartData = [];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayDay = new Date().getDay();
  for (let i = 6; i >= 0; i--) {
    let dayIndex = (todayDay - i);
    if (dayIndex < 0) dayIndex += 7;
    chartData.push({
      name: days[dayIndex],
      revenue: Math.floor(Math.random() * 5000) + 1000,
      bookings: Math.floor(Math.random() * 10) + 1
    });
  }

  // Attempt to query real data from Supabase
  if (process.env.SUPABASE_URL) {
    const supabase = require('../supabaseClient');
    const todayStr = new Date().toISOString().split('T')[0];

    try {
      // 1. Real Revenue: Sum of "Paid" invoices created today
      // (Assuming an invoices table exists in Supabase, fallback to 0 if it errors)
      const { data: invoices, error: invError } = await supabase
        .from('invoices')
        .select('totalAmount, status, created_at')
        .eq('status', 'Paid')
        .gte('created_at', `${todayStr}T00:00:00.000Z`);

      if (!invError && invoices) {
        totalRevenue = invoices.reduce((sum, inv) => sum + parseFloat(inv.totalAmount || 0), 0);
      }

      // 2. Active Bookings
      const { count: bCount, error: bError } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .in('status', ['Confirmed', 'Pending']);
      
      if (!bError) activeBookings = bCount || 0;

      // 3. New Leads (Mocked for now since kanban isn't fully migrated)
      newLeads = 3; 

      // 4. Unread Messages (Mocked)
      unreadMessages = 2;

    } catch (err) {
      console.error("Error fetching Supabase stats:", err);
    }
  } else {
    // Fallback to local mock files if Supabase is not configured
    const bookings = readJson('bookings.json');
    const kanban = readJson('kanbanTasks.json');
    const invoices = readJson('invoices.json');

    activeBookings = bookings.filter(b => b.status === 'Confirmed' || b.status === 'Pending').length;

    invoices.forEach(inv => {
      if (inv.status !== 'Cancelled') {
        totalRevenue += parseFloat(inv.totalAmount || 0);
      }
    });

    kanban.forEach(task => {
      if (task.status === 'todo') newLeads++;
    });

    unreadMessages = Math.floor(Math.random() * 5) + 1;
    
    recentActivity = [
      ...bookings.slice(-3).map(b => ({
        id: `b_${b.id}`,
        type: 'booking',
        text: `Booking ${b.pnr || b.id} confirmed`,
        time: b.createdAt || new Date().toISOString()
      }))
    ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 5);
  }

  return {
    revenue: totalRevenue,
    activeBookings,
    newLeads,
    unreadMessages,
    chartData,
    recentActivity
  };
};

module.exports = {
  getDashboardStats
};
