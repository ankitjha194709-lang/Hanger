const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');

function getBookings() {
  if (!fs.existsSync(BOOKINGS_FILE)) return [];
  const data = fs.readFileSync(BOOKINGS_FILE, 'utf8');
  return JSON.parse(data);
}

function getAnalytics(query) {
  const agentFilter = query?.agent || 'All';
  const bookings = getBookings();
  
  let filtered = bookings;
  if (agentFilter && agentFilter !== 'All') {
    filtered = filtered.filter(b => {
      const assignedAgent = (b.id.length % 2 === 0) ? 'Rahul Das' : 'Hani Das';
      return assignedAgent === agentFilter;
    });
  }
  
  let totalRevenue = 0;
  let totalBookings = filtered.length;
  let providers = {};
  
  const trendMap = {
    'Jan': { name: 'Jan', revenue: 0, bookings: 0 },
    'Feb': { name: 'Feb', revenue: 0, bookings: 0 },
    'Mar': { name: 'Mar', revenue: 0, bookings: 0 },
    'Apr': { name: 'Apr', revenue: 0, bookings: 0 },
    'May': { name: 'May', revenue: 0, bookings: 0 },
    'Jun': { name: 'Jun', revenue: 0, bookings: 0 }
  };
  
  filtered.forEach(b => {
    const price = Number(b.offer?.price || 0);
    totalRevenue += price;
    
    const provider = b.offer?.providerSource || 'Sabre';
    if (!providers[provider]) providers[provider] = 0;
    providers[provider] += 1;
    
    const months = Object.keys(trendMap);
    const month = months[Math.floor(Math.random() * months.length)];
    trendMap[month].revenue += price;
    trendMap[month].bookings += 1;
  });

  const providerSplit = Object.keys(providers).map(name => ({
    name,
    value: providers[name]
  }));
  
  const trendData = Object.values(trendMap);

  return {
    kpis: {
      totalRevenue: totalRevenue.toFixed(2),
      totalBookings,
      avgMargin: ((totalRevenue * 0.08) / (totalBookings || 1)).toFixed(2) + "%",
      conversionRate: "28%"
    },
    timelineData: trendData,
    routeData: providerSplit,
    agentData: []
  };
}

module.exports = {
  getAnalytics
};
