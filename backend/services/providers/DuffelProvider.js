const BookingProvider = require('./BookingProvider');
const { Duffel } = require('@duffel/api');
const apiKeys = require('../../../config/api-keys');

class DuffelProvider extends BookingProvider {
  constructor() {
    super();
    this.duffel = new Duffel({
      token: apiKeys.DUFFEL_ACCESS_TOKEN
    });
  }

  async searchOffers(origin, destination, dates, passengers) {
    const targetDate = dates;
    let slices = [{
      origin,
      destination,
      departure_date: targetDate
    }];

    const requestPayload = {
      passengers: Array.from({ length: typeof passengers === 'object' ? (parseInt(passengers.adults) || 1) : (parseInt(passengers) || 1) }).map(() => ({ type: 'adult' })),
      slices,
      return_offers: true
    };

    const offerRequest = await this.duffel.offerRequests.create(requestPayload);
    
    return offerRequest.data.offers.map(offer => {
      const flight = offer.slices[0].segments[0];
      return {
        id: offer.id,
        airline: flight.operating_carrier.name,
        airlineCode: flight.operating_carrier.iata_code,
        flightNumber: flight.operating_carrier_flight_number,
        route: `${origin} - ${destination}`,
        departureTime: flight.departing_at,
        arrivalTime: flight.arriving_at,
        duration: offer.slices[0].duration,
        price: parseFloat(offer.total_amount),
        baseFare: parseFloat(offer.base_amount),
        tax: parseFloat(offer.tax_amount),
        providerSource: 'Duffel',
        type: 'Published'
      };
    });
  }

  async priceOffer(offerId) {
    // Duffel guarantees price for a certain period, fetching the offer acts as a revalidation.
    const offer = await this.duffel.offers.get(offerId);
    return {
      offerId: offer.data.id,
      total_amount: offer.data.total_amount,
      total_currency: offer.data.total_currency,
      confirmed: true,
      priceChanged: false
    };
  }

  async createBooking(offer, passengersData) {
    // Duffel expects passengers to map to the offer's passenger IDs.
    // Since we are building an abstraction, we will fetch the offer to get the passenger IDs.
    const fullOffer = await this.duffel.offers.get(offer.id);
    const offerPassengers = fullOffer.data.passengers;
    
    const duffelPassengers = passengersData.map((p, index) => ({
      id: offerPassengers[index].id,
      family_name: p.lastName,
      given_name: p.firstName,
      born_on: p.dob || '1990-01-01',
      title: p.gender === 'M' ? 'mr' : 'ms',
      gender: p.gender === 'M' ? 'm' : 'f',
      email: p.email || 'test@example.com',
      phone_number: p.phone || '+1234567890'
    }));

    // Create a held order (Pay Later) to mimic traditional GDS PNR workflow
    const order = await this.duffel.orders.create({
      selected_offers: [offer.id],
      passengers: duffelPassengers,
      type: 'hold'
    });

    return {
      id: order.data.id,
      bookingRef: order.data.booking_reference,
      status: 'created', // mapped from held
      offer: offer,
      passengers: passengersData,
      created_at: order.data.created_at
    };
  }

  async addPayment(bookingId, paymentDetails) {
    // In Sabre, you add Form of Payment to the PNR before ticketing.
    // For Duffel, we will just record this in our internal state machine.
    // The actual payment capture against Duffel happens during issueTicket.
    return {
      id: bookingId,
      status: 'paid',
      payment: paymentDetails,
      updated_at: new Date().toISOString()
    };
  }

  async issueTicket(bookingId) {
    // Finalize the held order with Duffel's agency balance (test mode)
    const order = await this.duffel.orders.get(bookingId);
    
    // Create payment using Duffel Balance
    const payment = await this.duffel.orderPayments.create({
      order_id: bookingId,
      payment: {
        type: 'balance',
        amount: order.data.total_amount,
        currency: order.data.total_currency
      }
    });

    // The order is now ticketed by Duffel
    const ticketedOrder = await this.duffel.orders.get(bookingId);

    return {
      id: bookingId,
      status: 'ticketed',
      tickets: ticketedOrder.data.documents ? ticketedOrder.data.documents.map(doc => ({ ticketNumber: doc.unique_identifier })) : [{ ticketNumber: 'PENDING' }],
      updated_at: new Date().toISOString()
    };
  }

  async getBooking(bookingRef) {
    const order = await this.duffel.orders.get(bookingRef);
    return {
      id: order.data.id,
      bookingRef: order.data.booking_reference,
      status: order.data.synced_to_supplier ? 'ticketed' : 'created',
      updated_at: new Date().toISOString()
    };
  }

  async cancelBooking(bookingId) {
    const cancellation = await this.duffel.orderCancellations.create({
      order_id: bookingId
    });
    
    await this.duffel.orderCancellations.confirm(cancellation.data.id);

    return {
      id: bookingId,
      status: 'cancelled',
      updated_at: new Date().toISOString()
    };
  }

  async handleWebhook(event) {
    // Map Duffel webhook events to generic internal events
    return {
      type: event.type === 'order.created' ? 'booking_created' : 'booking_updated',
      data: event.data
    };
  }
}

module.exports = DuffelProvider;
