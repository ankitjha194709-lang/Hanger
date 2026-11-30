const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const apiKeys = require('../../config/api-keys');

const DATA_DIR = path.join(__dirname, '../data/itineraries');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function generateHTML(booking) {
  const { passengers, offer, bookingRef, internalStatus } = booking;
  
  const testWatermark = apiKeys.DEMO_MODE || offer.providerSource === 'Duffel' 
    ? `<div style="position: absolute; top: 30%; left: 10%; font-size: 60px; color: rgba(255, 0, 0, 0.1); transform: rotate(-45deg); pointer-events: none; white-space: nowrap; font-weight: bold; z-index: 1000;">TEST BOOKING — NOT A REAL TICKET</div>` 
    : '';

  const passengerRows = passengers.map(p => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #ddd;">${p.firstName} ${p.lastName}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd;">${p.passportNumber || 'N/A'}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd;">${p.frequentFlyer || 'N/A'}</td>
    </tr>
  `).join('');

  return `
    <html>
      <head>
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 30px; }
          .header h1 { margin: 0; font-size: 24px; text-transform: uppercase; letter-spacing: 2px; }
          .pnr { font-size: 20px; font-weight: bold; padding: 10px 20px; background: #f4f4f4; border: 1px solid #ddd; border-radius: 4px; }
          .section { margin-bottom: 40px; }
          .section-title { font-size: 14px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-bottom: 15px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th { text-align: left; padding: 8px; font-size: 12px; text-transform: uppercase; color: #666; background: #f9f9f9; }
          .flight-card { background: #f9f9f9; padding: 20px; border-radius: 8px; border: 1px solid #eee; margin-bottom: 20px; }
          .flight-header { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 15px; }
          .route { font-size: 18px; display: flex; align-items: center; gap: 10px; }
          .footer { margin-top: 60px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #999; text-align: center; }
        </style>
      </head>
      <body>
        ${testWatermark}
        <div class="header">
          <div>
            <h1>Hanger Itinerary</h1>
            <div style="margin-top: 5px; color: #666;">Booking Status: <strong style="color: #000; text-transform: uppercase;">${internalStatus}</strong></div>
          </div>
          <div class="pnr">PNR: ${bookingRef}</div>
        </div>

        <div class="section">
          <div class="section-title">Passenger Information</div>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Passport / ID</th>
                <th>Frequent Flyer</th>
              </tr>
            </thead>
            <tbody>
              ${passengerRows}
            </tbody>
          </table>
        </div>

        <div class="section">
          <div class="section-title">Flight Details</div>
          <div class="flight-card">
            <div class="flight-header">
              <div class="route">${offer.route}</div>
              <div>${offer.airline} ${offer.flightNumber}</div>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
              <div><strong>Departure:</strong> ${offer.departureTime}</div>
              <div><strong>Arrival:</strong> ${offer.arrivalTime}</div>
            </div>
            <div><strong>Class:</strong> ${offer.class}</div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Payment Summary</div>
          <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee;">
            <span>Base Fare + Taxes</span>
            <span>$${offer.price}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 15px 0; font-size: 18px; font-weight: bold;">
            <span>Total Paid</span>
            <span>$${offer.price}</span>
          </div>
        </div>

        <div class="footer">
          Thank you for booking with Hanger. For support, please reference your PNR: ${bookingRef}.
        </div>
      </body>
    </html>
  `;
}

async function generateItineraryPDF(booking) {
  const htmlContent = generateHTML(booking);
  const pdfPath = path.join(DATA_DIR, `${booking.bookingRef}.pdf`);
  
  try {
    const browser = await puppeteer.launch({ 
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox'] 
    });
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    await page.pdf({ 
      path: pdfPath, 
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
    });
    await browser.close();
    
    return { success: true, filePath: pdfPath };
  } catch (err) {
    console.error('Error generating PDF:', err);
    return { success: false, error: err.message };
  }
}

module.exports = {
  generateItineraryPDF
};
