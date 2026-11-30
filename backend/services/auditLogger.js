const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Layer 9: Audit Logger

// In production, this key should come from Vault and NEVER be stored in the codebase.
// Key must be exactly 32 bytes for AES-256.
const AUDIT_ENCRYPTION_KEY = process.env.AUDIT_ENCRYPTION_KEY || crypto.randomBytes(32);
const LOG_FILE_PATH = path.join(__dirname, '../../audit.log');

function encryptPII(text) {
  if (!text) return text;
  
  const iv = crypto.randomBytes(12); // GCM standard IV length
  const cipher = crypto.createCipheriv('aes-256-gcm', AUDIT_ENCRYPTION_KEY, iv);
  
  let encrypted = cipher.update(String(text), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag().toString('hex');
  
  // Format: iv:encrypted:authTag
  return `${iv.toString('hex')}:${encrypted}:${authTag}`;
}

function logEvent(eventLevel, pcc, agentId, action, rawData) {
  const timestamp = new Date().toISOString();
  const eventId = crypto.randomUUID();
  
  // Deep clone data to avoid mutating original
  const dataToLog = JSON.parse(JSON.stringify(rawData || {}));

  // Encrypt PII fields if present
  const piiFields = ['passengerName', 'email', 'phone', 'passportNumber', 'frequentFlyer'];
  
  for (const field of piiFields) {
    if (dataToLog[field]) {
      dataToLog[field] = encryptPII(dataToLog[field]);
    }
  }

  const logEntry = JSON.stringify({
    timestamp,
    eventId,
    eventLevel,
    pcc,
    agentId,
    action,
    data: dataToLog
  });

  // Append-only write stream. Does not allow modification of historical entries.
  fs.appendFile(LOG_FILE_PATH, logEntry + '\n', { flag: 'a' }, (err) => {
    if (err) console.error('[Audit Logger] Failed to write log:', err);
  });
  
  console.log(`[Audit Logger] ${eventLevel} event recorded for Agent: ${agentId}`);
}

module.exports = {
  logEvent
};
