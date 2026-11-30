// Mirrors backend/mockData.js — the app's real data structure.

export type Booking = {
  id: string
  route: string
  travel_date: string
  passengers: number
  price: number
  pnr: string
  agent_name: string
  booking_date: string
}

type Conversation = {
  id: string
  type: 'WhatsApp' | 'Email' | 'Call'
  message: string
  agent_name: string
  timestamp: string
}

export type Quote = {
  id: string
  fare: number
  airline: string
  status: 'Accepted' | 'Rejected' | 'Pending'
  agent_name: string
  timestamp: string
}

export type Customer = {
  id: string
  name: string
  phone: string
  email: string
  whatsapp: string
  passport_number: string
  nationality: string
  dob: string
  home_city: string
  created_at: string
  bookings: Booking[]
  conversations: Conversation[]
  quotes: Quote[]
}

export const mockCustomers: Customer[] = [
  {
    id: 'c1',
    name: 'Aarav Sharma',
    phone: '+61412345678',
    email: 'aarav.sharma@example.com',
    whatsapp: '+61412345678',
    passport_number: 'N8374625',
    nationality: 'Indian',
    dob: '1985-04-12',
    home_city: 'Sydney',
    created_at: '2023-11-10T10:00:00Z',
    bookings: [
      { id: 'b101', route: 'SYD - DEL', travel_date: '2023-12-15', passengers: 2, price: 2450, pnr: 'XYZ123', agent_name: 'Rahul Das', booking_date: '2023-11-20T14:30:00Z' },
      { id: 'b102', route: 'DEL - SYD', travel_date: '2024-01-10', passengers: 2, price: 2100, pnr: 'XYZ123', agent_name: 'Rahul Das', booking_date: '2023-11-20T14:30:00Z' },
      { id: 'b103', route: 'SYD - BOM', travel_date: '2024-04-05', passengers: 1, price: 1350, pnr: 'ABC987', agent_name: 'Hani Das', booking_date: '2024-03-01T09:15:00Z' },
    ],
    conversations: [
      { id: 'msg1', type: 'WhatsApp', message: 'Hi Aarav, your tickets to Delhi are confirmed. PNR: XYZ123.', agent_name: 'Rahul Das', timestamp: '2023-11-20T15:00:00Z' },
      { id: 'msg2', type: 'WhatsApp', message: 'Thanks Rahul. What is the baggage allowance?', agent_name: 'Aarav Sharma', timestamp: '2023-11-20T15:05:00Z' },
      { id: 'msg3', type: 'Email', message: 'Quote for April trip to Mumbai attached.', agent_name: 'Hani Das', timestamp: '2024-02-28T10:00:00Z' },
      { id: 'msg4', type: 'Call', message: 'Discussed visa requirements for layover in SIN.', agent_name: 'Hani Das', timestamp: '2024-03-01T09:00:00Z' },
    ],
    quotes: [
      { id: 'q1', fare: 2600, airline: 'Singapore Airlines', status: 'Rejected', agent_name: 'Rahul Das', timestamp: '2023-11-18T11:00:00Z' },
      { id: 'q2', fare: 2450, airline: 'Air India', status: 'Accepted', agent_name: 'Rahul Das', timestamp: '2023-11-19T14:00:00Z' },
      { id: 'q3', fare: 1350, airline: 'Qantas', status: 'Accepted', agent_name: 'Hani Das', timestamp: '2024-02-28T10:00:00Z' },
    ],
  },
  {
    id: 'c2',
    name: 'Priya Patel',
    phone: '+61498765432',
    email: 'priya.p@example.com',
    whatsapp: '+61498765432',
    passport_number: 'K9988776',
    nationality: 'Australian',
    dob: '1990-08-25',
    home_city: 'Melbourne',
    created_at: '2023-12-01T11:20:00Z',
    bookings: [
      { id: 'b201', route: 'MEL - BOM', travel_date: '2024-02-10', passengers: 4, price: 5200, pnr: 'LMN456', agent_name: 'Bani', booking_date: '2023-12-15T16:45:00Z' },
      { id: 'b202', route: 'BOM - MEL', travel_date: '2024-03-20', passengers: 4, price: 4800, pnr: 'LMN456', agent_name: 'Bani', booking_date: '2023-12-15T16:45:00Z' },
    ],
    conversations: [
      { id: 'msg5', type: 'WhatsApp', message: 'Can we get vegetarian meals for all 4 passengers?', agent_name: 'Priya Patel', timestamp: '2023-12-16T10:00:00Z' },
      { id: 'msg6', type: 'WhatsApp', message: 'Yes Priya, I have updated the meal preferences.', agent_name: 'Bani', timestamp: '2023-12-16T10:15:00Z' },
    ],
    quotes: [
      { id: 'q4', fare: 5500, airline: 'Malaysia Airlines', status: 'Rejected', agent_name: 'Bani', timestamp: '2023-12-10T09:30:00Z' },
      { id: 'q5', fare: 5200, airline: 'SriLankan Airlines', status: 'Accepted', agent_name: 'Bani', timestamp: '2023-12-14T15:00:00Z' },
    ],
  },
  {
    id: 'c3',
    name: 'Rohan Gupta',
    phone: '+61422334455',
    email: 'rohan.g@example.com',
    whatsapp: '+61422334455',
    passport_number: 'M4455667',
    nationality: 'Indian',
    dob: '1988-11-05',
    home_city: 'Sydney',
    created_at: '2024-01-05T09:00:00Z',
    bookings: [
      { id: 'b301', route: 'SYD - BLR', travel_date: '2024-05-12', passengers: 1, price: 1400, pnr: 'QWE789', agent_name: 'Ankan', booking_date: '2024-04-10T11:20:00Z' },
    ],
    conversations: [
      { id: 'msg7', type: 'Email', message: 'Please find your e-ticket attached.', agent_name: 'Ankan', timestamp: '2024-04-10T12:00:00Z' },
    ],
    quotes: [
      { id: 'q6', fare: 1400, airline: 'Cathay Pacific', status: 'Accepted', agent_name: 'Ankan', timestamp: '2024-04-08T14:00:00Z' },
    ],
  },
  {
    id: 'c4',
    name: 'Neha Singh',
    phone: '+61455667788',
    email: 'neha.singh@example.com',
    whatsapp: '+61455667788',
    passport_number: 'P1122334',
    nationality: 'Australian',
    dob: '1992-02-14',
    home_city: 'Melbourne',
    created_at: '2023-10-15T13:45:00Z',
    bookings: [
      { id: 'b401', route: 'MEL - DEL', travel_date: '2023-11-20', passengers: 2, price: 2600, pnr: 'RTY123', agent_name: 'Rahul Das', booking_date: '2023-10-25T10:00:00Z' },
      { id: 'b402', route: 'DEL - MEL', travel_date: '2023-12-20', passengers: 2, price: 2400, pnr: 'RTY123', agent_name: 'Rahul Das', booking_date: '2023-10-25T10:00:00Z' },
    ],
    conversations: [
      { id: 'msg8', type: 'WhatsApp', message: 'Thanks for the quick booking Rahul!', agent_name: 'Neha Singh', timestamp: '2023-10-25T10:30:00Z' },
    ],
    quotes: [
      { id: 'q7', fare: 2600, airline: 'Qantas', status: 'Accepted', agent_name: 'Rahul Das', timestamp: '2023-10-22T11:00:00Z' },
    ],
  },
  {
    id: 'c5',
    name: 'Vikram Reddy',
    phone: '+61488990011',
    email: 'vikram.r@example.com',
    whatsapp: '+61488990011',
    passport_number: 'L5566778',
    nationality: 'Indian',
    dob: '1975-09-30',
    home_city: 'Sydney',
    created_at: '2024-02-10T15:30:00Z',
    bookings: [
      { id: 'b501', route: 'SYD - HYD', travel_date: '2024-06-01', passengers: 3, price: 3900, pnr: 'UIO456', agent_name: 'Hani Das', booking_date: '2024-03-15T14:00:00Z' },
    ],
    conversations: [
      { id: 'msg9', type: 'Call', message: 'Client requested window seats for the kids.', agent_name: 'Hani Das', timestamp: '2024-03-15T13:45:00Z' },
    ],
    quotes: [
      { id: 'q8', fare: 4100, airline: 'Singapore Airlines', status: 'Rejected', agent_name: 'Hani Das', timestamp: '2024-03-12T10:00:00Z' },
      { id: 'q9', fare: 3900, airline: 'Malaysia Airlines', status: 'Accepted', agent_name: 'Hani Das', timestamp: '2024-03-14T11:00:00Z' },
    ],
  },
  {
    id: 'c6',
    name: 'Ananya Desai',
    phone: '+61411223344',
    email: 'ananya.d@example.com',
    whatsapp: '+61411223344',
    passport_number: 'J8899001',
    nationality: 'Australian',
    dob: '1982-06-18',
    home_city: 'Melbourne',
    created_at: '2023-09-05T09:15:00Z',
    bookings: [
      { id: 'b601', route: 'MEL - AMD', travel_date: '2023-10-15', passengers: 1, price: 1500, pnr: 'PAS789', agent_name: 'Bani', booking_date: '2023-09-20T10:30:00Z' },
      { id: 'b602', route: 'AMD - MEL', travel_date: '2023-11-10', passengers: 1, price: 1450, pnr: 'PAS789', agent_name: 'Bani', booking_date: '2023-09-20T10:30:00Z' },
      { id: 'b603', route: 'MEL - DEL', travel_date: '2024-07-20', passengers: 2, price: 2800, pnr: 'DFG123', agent_name: 'Bani', booking_date: '2024-05-01T11:00:00Z' },
    ],
    conversations: [
      { id: 'msg10', type: 'Email', message: 'Invoice for upcoming July trip.', agent_name: 'Bani', timestamp: '2024-05-01T11:30:00Z' },
    ],
    quotes: [
      { id: 'q10', fare: 2800, airline: 'Air India', status: 'Accepted', agent_name: 'Bani', timestamp: '2024-04-28T09:00:00Z' },
    ],
  },
  {
    id: 'c7',
    name: 'Sanjay Kumar',
    phone: '+61477889900',
    email: 'sanjay.k@example.com',
    whatsapp: '+61477889900',
    passport_number: 'H2233445',
    nationality: 'Indian',
    dob: '1968-12-05',
    home_city: 'Sydney',
    created_at: '2024-03-20T11:45:00Z',
    bookings: [
      { id: 'b701', route: 'SYD - CCU', travel_date: '2024-08-10', passengers: 1, price: 1600, pnr: 'HJK456', agent_name: 'Ankan', booking_date: '2024-04-25T15:00:00Z' },
    ],
    conversations: [
      { id: 'msg11', type: 'WhatsApp', message: 'Is the wheelchair assistance confirmed?', agent_name: 'Sanjay Kumar', timestamp: '2024-04-26T10:00:00Z' },
      { id: 'msg12', type: 'WhatsApp', message: 'Yes sir, it is added to your booking.', agent_name: 'Ankan', timestamp: '2024-04-26T10:05:00Z' },
    ],
    quotes: [
      { id: 'q11', fare: 1600, airline: 'Singapore Airlines', status: 'Accepted', agent_name: 'Ankan', timestamp: '2024-04-20T14:00:00Z' },
    ],
  },
  {
    id: 'c8',
    name: 'Kavita Iyer',
    phone: '+61433445566',
    email: 'kavita.i@example.com',
    whatsapp: '+61433445566',
    passport_number: 'G6677889',
    nationality: 'Australian',
    dob: '1995-03-22',
    home_city: 'Melbourne',
    created_at: '2023-11-25T14:00:00Z',
    bookings: [
      { id: 'b801', route: 'MEL - MAA', travel_date: '2023-12-28', passengers: 1, price: 1700, pnr: 'LZX789', agent_name: 'Rahul Das', booking_date: '2023-12-05T09:30:00Z' },
      { id: 'b802', route: 'MAA - MEL', travel_date: '2024-01-25', passengers: 1, price: 1650, pnr: 'LZX789', agent_name: 'Rahul Das', booking_date: '2023-12-05T09:30:00Z' },
    ],
    conversations: [
      { id: 'msg13', type: 'WhatsApp', message: 'Happy to help with your trip to Chennai!', agent_name: 'Rahul Das', timestamp: '2023-12-05T10:00:00Z' },
    ],
    quotes: [
      { id: 'q12', fare: 1700, airline: 'Malaysia Airlines', status: 'Accepted', agent_name: 'Rahul Das', timestamp: '2023-12-01T11:00:00Z' },
    ],
  },
  {
    id: 'c9',
    name: 'Amit Joshi',
    phone: '+61466778899',
    email: 'amit.j@example.com',
    whatsapp: '+61466778899',
    passport_number: 'F3344556',
    nationality: 'Indian',
    dob: '1980-10-10',
    home_city: 'Sydney',
    created_at: '2024-04-02T10:20:00Z',
    bookings: [
      { id: 'b901', route: 'SYD - DEL', travel_date: '2024-09-05', passengers: 2, price: 2900, pnr: 'CVB123', agent_name: 'Hani Das', booking_date: '2024-05-15T16:00:00Z' },
    ],
    conversations: [
      { id: 'msg14', type: 'Email', message: 'Please review the updated itinerary.', agent_name: 'Hani Das', timestamp: '2024-05-15T16:30:00Z' },
    ],
    quotes: [
      { id: 'q13', fare: 3100, airline: 'Qantas', status: 'Rejected', agent_name: 'Hani Das', timestamp: '2024-05-10T09:00:00Z' },
      { id: 'q14', fare: 2900, airline: 'Air India', status: 'Accepted', agent_name: 'Hani Das', timestamp: '2024-05-14T14:00:00Z' },
    ],
  },
  {
    id: 'c10',
    name: 'Divya Nair',
    phone: '+61400112233',
    email: 'divya.n@example.com',
    whatsapp: '+61400112233',
    passport_number: 'D7788990',
    nationality: 'Australian',
    dob: '1991-07-12',
    home_city: 'Melbourne',
    created_at: '2023-08-15T12:00:00Z',
    bookings: [
      { id: 'b1001', route: 'MEL - COK', travel_date: '2023-09-20', passengers: 1, price: 1300, pnr: 'NMJ456', agent_name: 'Bani', booking_date: '2023-08-25T11:00:00Z' },
      { id: 'b1002', route: 'COK - MEL', travel_date: '2023-10-20', passengers: 1, price: 1250, pnr: 'NMJ456', agent_name: 'Bani', booking_date: '2023-08-25T11:00:00Z' },
      { id: 'b1003', route: 'MEL - COK', travel_date: '2024-10-15', passengers: 2, price: 2700, pnr: 'GHJ789', agent_name: 'Ankan', booking_date: '2024-06-01T10:00:00Z' },
    ],
    conversations: [
      { id: 'msg15', type: 'WhatsApp', message: 'Hi Bani, can I change my return date?', agent_name: 'Divya Nair', timestamp: '2023-09-25T09:00:00Z' },
      { id: 'msg16', type: 'WhatsApp', message: 'Let me check the penalty fees and get back to you.', agent_name: 'Bani', timestamp: '2023-09-25T09:15:00Z' },
      { id: 'msg17', type: 'WhatsApp', message: 'Booking confirmed for your October trip.', agent_name: 'Ankan', timestamp: '2024-06-01T10:30:00Z' },
    ],
    quotes: [
      { id: 'q15', fare: 1300, airline: 'SriLankan Airlines', status: 'Accepted', agent_name: 'Bani', timestamp: '2023-08-20T14:00:00Z' },
      { id: 'q16', fare: 2700, airline: 'Singapore Airlines', status: 'Accepted', agent_name: 'Ankan', timestamp: '2024-05-28T11:00:00Z' },
    ],
  },
]

