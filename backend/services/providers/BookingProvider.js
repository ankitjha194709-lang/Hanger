/**
 * BookingProvider.js
 * 
 * Abstract interface for GDS Booking Providers.
 * 
 * IMPORTANT: Sabre integration will arrive via one of two possible paths:
 * 1. Sabre REST APIs (Offer/Order model closer to Duffel's shape).
 * 2. Legacy Sabre SOAP stack (Separate stateful calls: Bargain Finder Max -> Enhanced Air Book -> Passenger Details -> Payment -> Air Ticket) with session-token based authentication.
 * 
 * This interface is deliberately shaped like the traditional GDS PNR workflow (search, price, book, pay, ticket).
 * It must degrade gracefully to the simpler REST flow while NOT breaking if the legacy SOAP flow is required.
 * Do not optimize this interface around Duffel's simplicity. Every method must remain justified by eventual Sabre requirements.
 */

class BookingProvider {
  /**
   * Search for flight offers.
   * @param {string} origin 
   * @param {string} destination 
   * @param {string} dates 
   * @param {number|object} passengers 
   * @returns {Promise<Array<Object>>} Array of Offer objects
   */
  async searchOffers(origin, destination, dates, passengers) {
    throw new Error('Method searchOffers must be implemented by subclass');
  }

  /**
   * Re-validate and fetch live pricing for a specific offer before booking.
   * @param {string} offerId 
   * @returns {Promise<Object>} PricedOffer with live pricing
   */
  async priceOffer(offerId) {
    throw new Error('Method priceOffer must be implemented by subclass');
  }

  /**
   * Create a booking (equivalent to a PNR) but do NOT issue a ticket yet.
   * This is a held/pay-later order where supported.
   * @param {Object} offer 
   * @param {Array<Object>} passengers 
   * @returns {Promise<Object>} Booking object (PNR equivalent)
   */
  async createBooking(offer, passengers) {
    throw new Error('Method createBooking must be implemented by subclass');
  }

  /**
   * Add a payment element (Form of Payment) to the booking.
   * @param {string} bookingId 
   * @param {Object} paymentDetails 
   * @returns {Promise<Object>} Updated Booking object
   */
  async addPayment(bookingId, paymentDetails) {
    throw new Error('Method addPayment must be implemented by subclass');
  }

  /**
   * Finalize the booking and issue e-tickets.
   * @param {string} bookingId 
   * @returns {Promise<Object>} Ticket object with e-ticket numbers
   */
  async issueTicket(bookingId) {
    throw new Error('Method issueTicket must be implemented by subclass');
  }

  /**
   * Get the current state of a booking.
   * @param {string} bookingRef 
   * @returns {Promise<Object>} Current booking state
   */
  async getBooking(bookingRef) {
    throw new Error('Method getBooking must be implemented by subclass');
  }

  /**
   * Cancel a booking.
   * @param {string} bookingId 
   * @returns {Promise<Object>} Cancellation confirmation
   */
  async cancelBooking(bookingId) {
    throw new Error('Method cancelBooking must be implemented by subclass');
  }

  /**
   * Normalize provider-specific webhooks into generic internal events.
   * @param {Object} event 
   * @returns {Promise<Object>} Normalized internal event
   */
  async handleWebhook(event) {
    throw new Error('Method handleWebhook must be implemented by subclass');
  }
}

module.exports = BookingProvider;
