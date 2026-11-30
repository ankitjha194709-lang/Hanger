const axios = require('axios');
const apiKeys = require('../../config/api-keys');

let cachedSabreToken = null;
let tokenExpiresAt = null;

async function getSabreToken() {
  if (cachedSabreToken && tokenExpiresAt && Date.now() < tokenExpiresAt) {
    return cachedSabreToken;
  }

  const clientId = apiKeys.SABRE_CLIENT_ID;
  const clientSecret = apiKeys.SABRE_CLIENT_SECRET;
  
  // Sabre requires double-base64 encoding for standard REST API auth
  const encodedClientId = Buffer.from(clientId).toString('base64');
  const encodedClientSecret = Buffer.from(clientSecret).toString('base64');
  const combined = `${encodedClientId}:${encodedClientSecret}`;
  const encodedCredentials = Buffer.from(combined).toString('base64');

  try {
    const response = await axios.post(
      'https://api.cert.platform.sabre.com/v2/auth/token',
      'grant_type=client_credentials',
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${encodedCredentials}`
        }
      }
    );
    cachedSabreToken = response.data.access_token;
    tokenExpiresAt = Date.now() + (response.data.expires_in * 1000) - (5 * 60 * 1000);
    return cachedSabreToken;
  } catch (error) {
    console.error('[sabreService] Failed to get Sabre token', error?.response?.data || error.message);
    throw new Error('Failed to authenticate with Sabre API');
  }
}

const generateMockSabreResponse = (command) => {
  const upperCmd = command.toUpperCase().trim();
  
  // Availability check (e.g. 1SYDEL15JUL)
  if (/^1[A-Z]{6}[0-9]{2}[A-Z]{3}$/.test(upperCmd)) {
    return `15JUL TUE SYD/AEST DEL/IST  8.50
 1  SQ 212 J9 C9 D9 U9 /SYD 1 SIN 3 0755  1415  E0/77W       8:20
    SQ 406 J9 C9 D9 U9 /SIN 3 DEL 3 1625  1935  E0/388       5:40
 2  AI 301 Y9 B9 M9 H9 /SYD 1 DEL 3 0945  1630  E0/788  12:15
 3  QF  67 Y9 B9 H9 K9 /SYD 1 BKK   0930  1610  E0/333       9:40
    AI 333 Y9 B9 M9 H9 /BKK   DEL 3 1900  2215  E0/320       4:45`;
  }
  
  // Fare Display (FD)
  if (upperCmd.startsWith('FD')) {
    return `SYD-DEL /15JUL24 /AI
CX FARES
  FARE BASIS     OW   RT   BKG  MIN/MAX  ADV  SEASONS
1 YLEOW         750        Y      -/ 1Y   -    -
2 MLEOW         600        M      -/ 6M   -    -
3 HLEOW         450        H      -/ 3M  14    -`;
  }

  // Fare Quote (WPNI or PQ)
  if (upperCmd.startsWith('WPNI') || upperCmd.startsWith('PQ')) {
    return `PSGR TYPE  ADT - ADULT
BASE FARE  EQUIV AMT  TAXES/FEES/CHARGES  TOTAL
AUD 800.00            AUD 150.00 XT       AUD 950.00
XT 50.00YQ 40.00YR 60.00UO
FARE BASIS: HLEOW
VALIDATING CARRIER: AI`;
  }

  // Sell command (0B1...)
  if (upperCmd.startsWith('0')) {
    return `*`;
  }

  // Passenger names (-SEN/)
  if (upperCmd.startsWith('-')) {
    return `*`;
  }

  // Contact info (9...)
  if (upperCmd.startsWith('9')) {
    return `*`;
  }

  // Email/Ticketing agent (PE... or 7TAW...)
  if (upperCmd.startsWith('PE') || upperCmd.startsWith('7')) {
    return `*`;
  }

  // Receive/Save/End (6... or ER)
  if (upperCmd.startsWith('6') || upperCmd === 'ER' || upperCmd.includes('$ER')) {
    return `OK - PNR XYT78K`;
  }

  // Ignore/Retrieve (IR)
  if (upperCmd === 'IR') {
    return `IGNORED - PNR XYT78K`;
  }

  // SSR (3...)
  if (upperCmd.startsWith('3')) {
    return `*`;
  }

  // Seat selection (4G...)
  if (upperCmd.startsWith('4G')) {
    return `SEAT ASSIGNMENT ACCEPTED`;
  }

  // Fare entry (5F...)
  if (upperCmd.startsWith('5F') || upperCmd.startsWith('5P')) {
    return `*`;
  }

  // Queue (QP...)
  if (upperCmd.startsWith('QP')) {
    return `PLACED ON QUEUE 10 CATEGORY 11`;
  }

  // Email (EMR)
  if (upperCmd === 'EMR') {
    return `EMAIL GENERATED TO PASSENGER`;
  }

  // Ticket verify (*T)
  if (upperCmd === '*T') {
    return `TKT 098-1234567890 ISSUED`;
  }

  // Itinerary verify (*A)
  if (upperCmd === '*A') {
    return `1.1 SHARMA/AARAV MR
1 AI 301 H 15JUL SYDDEL HK1 0945 1630
TKT/TIME LIMIT
  1.T-10JUL
PHONES
  1.SYD 61412345678`;
  }

  // Default response
  return `FORMAT ERROR`;
};

async function executeCommand(command) {
  // Use Sabre live mode switch specifically
  if (apiKeys.SABRE_LIVE_MODE === false || apiKeys.DEMO_MODE === true && apiKeys.SABRE_LIVE_MODE !== true) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(generateMockSabreResponse(command));
      }, Math.random() * 500 + 200); // 200-700ms realistic delay
    });
  } else {
    console.log(`[sabreService] Executing live command against Sabre API: ${command}`);
    try {
      const token = await getSabreToken();
      const payload = {
        "sabreCommand": {
          "command": command
        }
      };

      const response = await axios.post(
        'https://api.cert.platform.sabre.com/v1/sabre-command',
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      // The sabre-command API response structure typically has sabreCommandRS or similar.
      // Often it's response.data.SabreCommandLLSRS.Response or simple string. We'll extract raw.
      const responseData = response.data;
      if (responseData && responseData.SabreCommandLLSRS && responseData.SabreCommandLLSRS.Response) {
          return responseData.SabreCommandLLSRS.Response;
      }
      return JSON.stringify(responseData);
    } catch (error) {
      console.error("[sabreService] Live command failed", error?.response?.data || error.message);
      return `SABRE API ERROR: ${error.message}`;
    }
  }
}

module.exports = {
  executeCommand
};
