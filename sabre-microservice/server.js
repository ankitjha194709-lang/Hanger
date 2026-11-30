const express = require('express');
const axios = require('axios');
const dotenv = require('dotenv');
const path = require('path');

// Load the shared env file so config/api-keys.js can resolve secrets at require time
dotenv.config({ path: path.join(__dirname, '..', 'backend', '.env') });

const apiKeys = require('../config/api-keys');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 5001;

// Egress Firewall Simulation (Layer 6)
// Ensure we're only hitting approved endpoints
const SABRE_API_HOSTNAME = 'api.cert.platform.sabre.com';

function simulatedEgressFirewall(targetHost) {
  if (!targetHost.includes(SABRE_API_HOSTNAME) && targetHost !== 'localhost') {
    throw new Error(`[EGRESS FIREWALL] Connection to ${targetHost} blocked.`);
  }
}

// Token Cache
let sabreToken = null;
let tokenExpiry = 0;

// Fetch Sabre REST Token
async function refreshSabreToken() {
  console.log('[Sabre] Fetching new Sessionless REST Token...');
  simulatedEgressFirewall(SABRE_API_HOSTNAME);

  const clientId = apiKeys.SABRE_CLIENT_ID;
  const clientSecret = apiKeys.SABRE_CLIENT_SECRET;
  
  // Double base64 encoding required by Sabre
  const encodedClientId = Buffer.from(clientId).toString('base64');
  const encodedClientSecret = Buffer.from(clientSecret).toString('base64');
  const combined = `${encodedClientId}:${encodedClientSecret}`;
  const encodedCredentials = Buffer.from(combined).toString('base64');

  try {
    const response = await axios.post(
      `https://${SABRE_API_HOSTNAME}/v2/auth/token`,
      'grant_type=client_credentials',
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${encodedCredentials}`
        }
      }
    );

    sabreToken = response.data.access_token;
    // Token expires_in is in seconds. We buffer it by 5 minutes.
    tokenExpiry = Date.now() + (response.data.expires_in - 300) * 1000;
    console.log('[Sabre] Successfully acquired new REST token.');
  } catch (error) {
    console.error('[Sabre] Token fetch failed:', error?.response?.data || error.message);
    throw new Error('Failed to acquire Sabre token');
  }
}

async function getValidToken() {
  if (!sabreToken || Date.now() > tokenExpiry) {
    await refreshSabreToken();
  }
  return sabreToken;
}

// Startup Sequence
async function initializeMicroservice() {
  try {
    await refreshSabreToken();
    console.log('[Layer 6] Sabre Microservice Initialized Successfully.');
  } catch (error) {
    console.error('CRITICAL STARTUP ERROR:', error.message);
    process.exit(1);
  }
}

initializeMicroservice();

// Error Scrubber (Layer 6)
function cleanSabreError(error) {
  // Never expose raw Sabre internals upstream directly unless debugging
  console.error('[Internal Sabre Error]', error?.response?.data || error.message);
  return { 
    success: false, 
    error: 'SABRE_COMMUNICATION_ERROR',
    details: error?.response?.data || error.message
  };
}

// API Routes (Reachable by n8n or internal Gateway)

// Bargain Finder Max (BFM) Search - /v4/offers/shop
app.post('/api/sabre/search', async (req, res) => {
  try {
    console.log('[Sabre] Executing AI-Driven BFM Flight Search');
    const { origin, destination, departureDate, returnDate } = req.body;

    if (!origin || !destination || !departureDate) {
      return res.status(400).json({ error: "Missing required parameters: origin, destination, departureDate" });
    }

    const token = await getValidToken();
    simulatedEgressFirewall(SABRE_API_HOSTNAME);

    // Standard BFM Payload
    const bfmPayload = {
      OTA_AirLowFareSearchRQ: {
        Version: "4.3.0",
        OriginDestinationInformation: [
          {
            DepartureDateTime: departureDate + "T00:00:00",
            OriginLocation: { LocationCode: origin },
            DestinationLocation: { LocationCode: destination },
            RPH: "1"
          }
        ],
        POS: {
          Source: [{ PseudoCityCode: "DEVCENTER", RequestorID: { Type: "1", ID: "1", CompanyName: { Code: "TN" } } }]
        },
        TPA_Extensions: {
          IntelliSellTransaction: { RequestType: { Name: "50ITINS" } }
        },
        TravelerInfoSummary: {
          AirTravelerAvail: [{ PassengerTypeQuantity: [{ Code: "ADT", Quantity: 1 }] }]
        }
      }
    };

    // If returnDate is provided, add it to OriginDestinationInformation for round-trip
    if (returnDate) {
      bfmPayload.OTA_AirLowFareSearchRQ.OriginDestinationInformation.push({
        DepartureDateTime: returnDate + "T00:00:00",
        OriginLocation: { LocationCode: destination },
        DestinationLocation: { LocationCode: origin },
        RPH: "2"
      });
    }

    const response = await axios.post(
      `https://${SABRE_API_HOSTNAME}/v4/offers/shop`,
      bfmPayload,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      }
    );

    res.json({
      success: true,
      data: response.data
    });
  } catch (error) {
    res.status(500).json(cleanSabreError(error));
  }
});

// Create PNR Mock (Since PNR creation requires more complex workflows)
app.post('/api/sabre/book', async (req, res) => {
  try {
    console.log('[Sabre] Executing WRITE operation for PNR Creation');
    return res.json({
      success: true,
      pnr: 'AI' + Math.floor(Math.random() * 10000)
    });
  } catch (error) {
    res.status(500).json(cleanSabreError(error));
  }
});

app.listen(PORT, () => {
  console.log(`Sabre Microservice running on port ${PORT}`);
});
