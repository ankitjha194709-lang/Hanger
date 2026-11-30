const BookingProvider = require('./BookingProvider');
const crypto = require('crypto');

class MockProvider extends BookingProvider {
  async searchOffers(origin, destination, dates, passengers) {
    return [
      { id: 'mock_off_1', airline: 'Singapore Airlines', airlineCode: 'SQ', flightNumber: 'SQ221', source: 'Sabre', contentSource: 'ATPCO', fareType: 'Published', price: 1250, stops: 1, duration: '14h 30m', layover: '2h 10m in SIN', departureTime: '10:00 AM', arrivalTime: '08:00 PM', class: 'Economy', score: 99 },
      { id: 'mock_off_2', airline: 'Qantas', airlineCode: 'QF', flightNumber: 'QF67', source: 'Sabre', contentSource: 'ATPCO', fareType: 'Private', price: 1100, stops: 1, duration: '15h 45m', layover: '3h 30m in BKK', departureTime: '08:30 AM', arrivalTime: '07:45 PM', class: 'Economy', score: 85 }
    ];
  }

  async priceOffer(offerId) {
    return {
      offerId: offerId,
      total_amount: "1250.00",
      total_currency: "USD",
      confirmed: true,
      priceChanged: false
    };
  }

  async createBooking(offer, passengers) {
    const bookingId = 'MOCK_PNR_' + crypto.randomBytes(4).toString('hex').toUpperCase();
    return {
      id: bookingId,
      bookingRef: bookingId,
      status: 'created',
      offer: offer,
      passengers: passengers,
      created_at: new Date().toISOString()
    };
  }

  async addPayment(bookingId, paymentDetails) {
    return {
      id: bookingId,
      status: 'paid',
      payment: paymentDetails,
      updated_at: new Date().toISOString()
    };
  }

  async issueTicket(bookingId) {
    return {
      id: bookingId,
      status: 'ticketed',
      tickets: [
        { ticketNumber: '123-MOCK-456789' }
      ],
      updated_at: new Date().toISOString()
    };
  }

  async getBooking(bookingRef) {
    return {
      id: bookingRef,
      bookingRef: bookingRef,
      status: 'ticketed',
      updated_at: new Date().toISOString()
    };
  }

  async cancelBooking(bookingId) {
    return {
      id: bookingId,
      status: 'cancelled',
      updated_at: new Date().toISOString()
    };
  }

  async handleWebhook(event) {
    return {
      type: 'mock_event_handled',
      data: event
    };
  }
}

module.exports = MockProvider;
