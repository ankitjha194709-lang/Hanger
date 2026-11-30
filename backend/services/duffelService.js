const { Duffel } = require('@duffel/api');
const apiKeys = require('../../config/api-keys');

const duffel = new Duffel({
  token: apiKeys.DUFFEL_ACCESS_TOKEN
});

const duffelService = {
  searchFares: async (params) => {
    try {
      const { origin, destination, date, departureDate, passengers = 1, cabin = 'economy', provider } = params;
      const targetDate = departureDate || date;
      
      if (!origin || !destination || !targetDate) {
        throw new Error('Origin, destination, and date are required');
      }

      let slices = [];
      if (params.segments && params.segments.length > 0) {
        slices = params.segments.map(seg => ({
          origin: seg.origin,
          destination: seg.destination,
          departure_date: seg.date
        }));
      } else {
        slices = [{
          origin,
          destination,
          departure_date: targetDate
        }];
      }

      const adultCount = typeof passengers === 'object' && passengers !== null
        ? (parseInt(passengers.adults) || 1)
        : (parseInt(passengers) || 1);
      const childCount = typeof passengers === 'object' && passengers !== null
        ? (parseInt(passengers.children) || 0)
        : 0;

      const passengerList = [];
      for (let i = 0; i < adultCount; i++) {
        passengerList.push({ type: 'adult' });
      }
      for (let i = 0; i < childCount; i++) {
        passengerList.push({ type: 'adult' }); // Duffel test mode handles adult type reliably
      }

      const requestPayload = {
        passengers: passengerList.length > 0 ? passengerList : [{ type: 'adult' }],
        slices,
        return_offers: true
      };

      if (cabin) {
        const normalizedCabin = cabin.toLowerCase().replace(' ', '_');
        if (['economy', 'premium_economy', 'business', 'first'].includes(normalizedCabin)) {
          requestPayload.cabin_class = normalizedCabin;
        }
      }

      const offerRequest = await duffel.offerRequests.create(requestPayload);

      let offers = offerRequest?.data?.offers || [];
      
      // Temporary filtering for demo tabs
      if (provider === 'Indigo') {
        const indigoOffers = offers.filter(o => o.owner?.iata_code === '6E' || (o.owner?.name && o.owner.name.toLowerCase().includes('indigo')));
        if (indigoOffers.length > 0) {
          offers = indigoOffers;
        } else {
          // Fallback if no real Indigo flights exist on Duffel for this route
          offers = offers.slice(0, 3);
        }
      }

      // Transform Duffel Offers to Hanger FareCard format
      const fares = offers.map((offer, idx) => {
        const slice = offer.slices && offer.slices.length > 0 ? offer.slices[0] : null;
        const segment = slice?.segments && slice.segments.length > 0 ? slice.segments[0] : null;
        const lastSegment = slice?.segments && slice.segments.length > 0 ? slice.segments[slice.segments.length - 1] : segment;
        
        return {
          id: offer.id,
          airline: offer.owner?.name || 'Unknown Airline',
          airlineCode: offer.owner?.iata_code || 'UN',
          flightNumber: segment?.operating_carrier_flight_number || segment?.marketing_carrier_flight_number || 'N/A',
          route: offer.slices.length > 1 
            ? `${offer.slices[0]?.origin?.iata_code || ''} - ${offer.slices[0]?.destination?.iata_code || ''} - ${offer.slices[offer.slices.length - 1]?.destination?.iata_code || ''}` 
            : `${slice?.origin?.iata_code || origin} - ${slice?.destination?.iata_code || destination}`,
          departureTime: segment?.departing_at ? segment.departing_at.substring(11, 16) : '--:--',
          arrivalTime: lastSegment?.arriving_at ? lastSegment.arriving_at.substring(11, 16) : '--:--',
          duration: slice?.duration ? slice.duration.replace('PT', '').toLowerCase() : '--',
          price: parseFloat(offer.total_amount),
          baseFare: parseFloat(offer.base_amount || offer.total_amount),
          tax: parseFloat(offer.tax_amount || 0),
          providerSource: provider || offer.source || 'Duffel',
          type: offer.total_currency === 'USD' ? 'Published' : 'Net',
          score: 100 - idx
        };
      });

      return fares;
    } catch (error) {
      console.error('Duffel API Error:', error);
      const detailedMessage = (error.errors && error.errors.length > 0)
        ? error.errors.map(e => e.message || e.title).join('; ')
        : (error.message || 'Unknown Duffel API error');
      const enhancedError = new Error(detailedMessage);
      enhancedError.errors = error.errors;
      throw enhancedError;
    }
  }
};

module.exports = duffelService;
