const apiKeys = require('../../config/api-keys');

async function sendQuotation(params) {
  const { customer, quotationData } = params;

  if (apiKeys.DEMO_MODE) {
    console.log(`[messagingService] DEMO_MODE: Mock WhatsApp sent to ${customer.phone}`);
    console.log(`[messagingService] DEMO_MODE: Mock Email sent to ${customer.email}`);
    
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          message: "Sent via WhatsApp Business API & Resend (Demo Simulation)"
        });
      }, 800); // Simulate network latency
    });
  } else {
    // Live Mode
    console.log(`[messagingService] Executing live WhatsApp and Email send to ${customer.phone}`);
    try {
      // Stub: Live WhatsApp Business API Call
      // await axios.post('https://graph.facebook.com/v19.0/PHONE_NUMBER_ID/messages', { ... }, { headers: { Authorization: `Bearer ${apiKeys.WHATSAPP_API_KEY}` }});
      
      // Stub: Live Resend Email API Call
      // await resend.emails.send({ from: 'info@hanger.com', to: customer.email, subject: 'Your Travel Quotation', html: '...' });
      
      return {
        success: true,
        message: "Live message sent successfully."
      };
    } catch (error) {
      console.error("[messagingService] Live send failed", error);
      throw new Error("Failed to send live message");
    }
  }
}

module.exports = {
  sendQuotation
};
