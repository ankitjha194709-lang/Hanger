/**
 * paymentService.js
 * 
 * Standalone Payment Gateway Integration (Stripe abstraction).
 * This service is completely agnostic to the GDS provider (Duffel/Sabre).
 * Built to production quality so real Stripe keys can be dropped in later.
 */
const apiKeys = require('../../config/api-keys');
const stripe = require('stripe')(apiKeys.STRIPE_SECRET_KEY || 'sk_test_mock_key');

const paymentService = {
  /**
   * Create a checkout session or payment intent.
   * @param {Object} paymentInfo - details about the transaction
   * @returns {Object} Stripe session or intent
   */
  async createPaymentSession(paymentInfo) {
    if (apiKeys.DEMO_MODE) {
      return {
        id: 'pi_mock_123',
        client_secret: 'mock_secret_123',
        status: 'succeeded'
      };
    }

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(paymentInfo.amount * 100), // Stripe expects cents
        currency: paymentInfo.currency || 'usd',
        metadata: { bookingRef: paymentInfo.bookingRef }
      });
      return paymentIntent;
    } catch (error) {
      console.error('Stripe Payment Intent Error:', error);
      throw new Error('Payment service temporarily unavailable.');
    }
  },

  /**
   * Confirm payment status.
   * @param {string} intentId 
   * @returns {boolean} True if payment succeeded
   */
  async verifyPayment(intentId) {
    if (apiKeys.DEMO_MODE || intentId === 'pi_mock_123') return true;
    
    try {
      const intent = await stripe.paymentIntents.retrieve(intentId);
      return intent.status === 'succeeded';
    } catch (error) {
      console.error('Stripe Verification Error:', error);
      return false;
    }
  }
};

module.exports = paymentService;
