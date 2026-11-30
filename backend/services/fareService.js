const apiKeys = require('../../config/api-keys');

const baseMockFares = [
  { id: 'f1', airline: 'Singapore Airlines', airlineCode: 'SQ', flightNumber: 'SQ221', source: 'Sabre', contentSource: 'ATPCO', fareType: 'Published', price: 1250, stops: 1, duration: '14h 30m', layover: '2h 10m in SIN', departureTime: '10:00 AM', arrivalTime: '08:00 PM', class: 'Economy' },
  { id: 'f2', airline: 'Qantas', airlineCode: 'QF', flightNumber: 'QF67', source: 'Sabre', contentSource: 'ATPCO', fareType: 'Private', price: 1100, stops: 1, duration: '15h 45m', layover: '3h 30m in BKK', departureTime: '08:30 AM', arrivalTime: '07:45 PM', class: 'Economy' },
  { id: 'f3', airline: 'Air India', airlineCode: 'AI', flightNumber: 'AI301', source: 'Sabre', contentSource: 'LCC', fareType: 'Web', price: 950, stops: 0, duration: '12h 15m', layover: 'Direct', departureTime: '09:45 AM', arrivalTime: '04:30 PM', class: 'Economy' },
  { id: 'f4', airline: 'Malaysia Airlines', airlineCode: 'MH', flightNumber: 'MH122', source: 'Sabre', contentSource: 'ATPCO', fareType: 'Net', price: 890, stops: 1, duration: '16h 20m', layover: '4h 00m in KUL', departureTime: '11:15 AM', arrivalTime: '10:05 PM', class: 'Economy' },
  { id: 'f5', airline: 'Emirates', airlineCode: 'EK', flightNumber: 'EK415', source: 'Sabre', contentSource: 'ATPCO', fareType: 'Published', price: 2100, stops: 1, duration: '18h 00m', layover: '2h 45m in DXB', departureTime: '06:00 AM', arrivalTime: '08:30 PM', class: 'Business' },
  { id: 'f6', airline: 'Cathay Pacific', airlineCode: 'CX', flightNumber: 'CX104', source: 'Sabre', contentSource: 'NDC', fareType: 'Private', price: 1450, stops: 1, duration: '15h 10m', layover: '1h 50m in HKG', departureTime: '02:00 PM', arrivalTime: '11:40 PM', class: 'Economy' },
  { id: 'f7', airline: 'Singapore Airlines', airlineCode: 'SQ', flightNumber: 'SQ321', source: 'Sabre', contentSource: 'ATPCO', fareType: 'Published', price: 3400, stops: 0, duration: '11h 10m', layover: 'Direct', departureTime: '06:00 PM', arrivalTime: '05:10 AM', class: 'First' },
  { id: 'f8', airline: 'Scoot', airlineCode: 'TR', flightNumber: 'TR12', source: 'Sabre', contentSource: 'LCC', fareType: 'Web', price: 650, stops: 0, duration: '12h 00m', layover: 'Direct', departureTime: '05:00 AM', arrivalTime: '05:00 PM', class: 'Economy' },
];

async function searchFares(params) {
  // Extract BFM parameters
  const {
    segments = [], // array of { origin, destination, date }
    passengers = { adults: 1, children: 0, infants: 0, infantsInLap: 0, infantsOwnSeat: 0 },
    cabin = 'Any',
    contentSource = 'All', // ATPCO, LCC, NDC, All
    pcc = 'DEFAULT',
    stops = 'Any', // 0, 1, 2, Any
    preferredAirlines = [],
    excludedAirlines = [],
    // Legacy fallback parameters for AI Search
    origin, destination, date, priorityMode
  } = params;

  if (apiKeys.DEMO_MODE) {
    return new Promise((resolve) => {
      // Simulate realistically long BFM response for multi-city
      const latency = segments.length > 2 ? 3000 : 1500;
      
      setTimeout(() => {
        let results = [...baseMockFares];

        // 1. Filter by Cabin (if not Any)
        if (cabin !== 'Any') {
          results = results.filter(f => f.class === cabin);
        }

        // 2. Filter by Content Source (if not All)
        if (contentSource !== 'All') {
          results = results.filter(f => f.contentSource === contentSource);
        }

        // 3. Filter by Stops
        if (stops !== 'Any') {
          results = results.filter(f => f.stops <= parseInt(stops, 10));
        }

        // 4. Filter by Airlines
        if (preferredAirlines.length > 0) {
          results = results.filter(f => preferredAirlines.includes(f.airlineCode));
        }
        if (excludedAirlines.length > 0) {
          results = results.filter(f => !excludedAirlines.includes(f.airlineCode));
        }

        // 5. Calculate Price based on passenger count logic
        const totalPax = passengers.adults + passengers.children + passengers.infantsOwnSeat + (passengers.infantsInLap * 0.1); // Infants in lap are 10%

        // Customize results slightly to map to requested segments
        const primaryOrigin = segments.length > 0 ? segments[0].origin : origin;
        const finalDest = segments.length > 0 ? segments[segments.length - 1].destination : destination;

        const customizedFares = results.map(f => {
          const finalPrice = Math.round(f.price * (totalPax || 1));
          return {
            ...f,
            price: finalPrice,
            route: `${primaryOrigin} - ${finalDest}`,
            fareRules: {
              refundability: f.fareType === 'Web' ? 'Non-refundable' : 'Partially refundable with fee',
              changeFee: f.fareType === 'Web' ? 'Not permitted' : '$150',
              baggage: f.class === 'Economy' ? '1x 23kg' : '2x 32kg'
            }
          };
        });
        
        resolve(customizedFares);
      }, latency);
    });
  } else {
    // Live Mode Sabre BFM logic would go here
    console.log(`[fareService] Executing live BFM search for PCC: ${pcc}`);
    throw new Error("Live GDS BFM search is not implemented yet in this version.");
  }
}

async function revalidateFare(fareId, currentPrice) {
  if (apiKeys.DEMO_MODE) {
    return new Promise((resolve) => {
      setTimeout(() => {
        // 20% chance to simulate a price change in DEMO_MODE
        const priceChanged = Math.random() < 0.2;
        if (priceChanged) {
          const newPrice = currentPrice + Math.floor(Math.random() * 100) + 50;
          resolve({ status: 'changed', newPrice });
        } else {
          resolve({ status: 'confirmed', newPrice: currentPrice });
        }
      }, 1200);
    });
  } else {
    throw new Error("Live GDS revalidation is not implemented yet.");
  }
}

module.exports = {
  searchFares,
  revalidateFare
};
