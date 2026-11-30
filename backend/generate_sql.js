const mockCustomers = require('./mockData.js');
const fs = require('fs');

let sql = `-- Supabase Schema and Seed Data for Hanger\n\n`;

sql += `-- 1. Create Tables\n`;
sql += `CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  whatsapp TEXT,
  passport_number TEXT,
  nationality TEXT,
  dob DATE,
  home_city TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);\n\n`;

sql += `CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  route TEXT,
  travel_date DATE,
  passengers INTEGER,
  price NUMERIC,
  pnr TEXT,
  agent_name TEXT,
  booking_date TIMESTAMPTZ
);\n\n`;

sql += `CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  type TEXT,
  message TEXT,
  agent_name TEXT,
  timestamp TIMESTAMPTZ
);\n\n`;

sql += `CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  fare NUMERIC,
  airline TEXT,
  status TEXT,
  agent_name TEXT,
  timestamp TIMESTAMPTZ
);\n\n`;

sql += `-- 2. Insert Data\n`;

for (const c of mockCustomers) {
  sql += `INSERT INTO customers (id, name, phone, email, whatsapp, passport_number, nationality, dob, home_city, created_at) VALUES (
    '${c.id}', '${c.name.replace(/'/g, "''")}', '${c.phone}', '${c.email}', '${c.whatsapp}', '${c.passport_number}', '${c.nationality}', '${c.dob}', '${c.home_city}', '${c.created_at}'
  ) ON CONFLICT (id) DO NOTHING;\n`;

  if (c.bookings) {
    for (const b of c.bookings) {
      sql += `INSERT INTO bookings (id, customer_id, route, travel_date, passengers, price, pnr, agent_name, booking_date) VALUES (
        '${b.id}', '${c.id}', '${b.route}', '${b.travel_date}', ${b.passengers}, ${b.price}, '${b.pnr}', '${b.agent_name}', '${b.booking_date}'
      ) ON CONFLICT (id) DO NOTHING;\n`;
    }
  }

  if (c.conversations) {
    for (const msg of c.conversations) {
      sql += `INSERT INTO conversations (id, customer_id, type, message, agent_name, timestamp) VALUES (
        '${msg.id}', '${c.id}', '${msg.type}', '${msg.message.replace(/'/g, "''")}', '${msg.agent_name}', '${msg.timestamp}'
      ) ON CONFLICT (id) DO NOTHING;\n`;
    }
  }

  if (c.quotes) {
    for (const q of c.quotes) {
      sql += `INSERT INTO quotes (id, customer_id, fare, airline, status, agent_name, timestamp) VALUES (
        '${q.id}', '${c.id}', ${q.fare}, '${q.airline}', '${q.status}', '${q.agent_name}', '${q.timestamp}'
      ) ON CONFLICT (id) DO NOTHING;\n`;
    }
  }
}

fs.writeFileSync('C:\\Users\\Admin\\.gemini\\antigravity\\brain\\a49038d8-72f8-4544-adb1-8a2d26d4cee6\\supabase_schema_and_seed.sql', sql);
console.log('SQL file generated successfully.');
