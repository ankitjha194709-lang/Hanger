const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const xss = require('xss');

// Mock Corporate IP Subnet and VPN Gateways (in a real app, this comes from ENV)
const VPN_GATEWAYS = ['127.0.0.1', '::1']; // include localhost for dev

/**
 * IP Allowlist Middleware (Layer 2)
 */
function ipAllowlist(req, res, next) {
  // Check x-forwarded-for if behind a load balancer, otherwise connection.remoteAddress
  const clientIp = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  
  // Clean IPv6-mapped IPv4 addresses (e.g. ::ffff:192.168.1.100)
  const cleanIp = clientIp.replace(/^::ffff:/, '');

  const isLocalHost = cleanIp === '127.0.0.1' || cleanIp === '::1';
  const isCorporateLan = cleanIp.startsWith('192.168.') || cleanIp.startsWith('10.') || cleanIp.startsWith('172.');
  const isVpn = VPN_GATEWAYS.includes(cleanIp);

  if (isLocalHost || isCorporateLan || isVpn) {
    next();
  } else {
    console.warn(`[Security] Blocked unauthorized IP: ${cleanIp}`);
    res.status(403).json({ error: 'Forbidden. Access restricted to Corporate LAN and VPN.' });
  }
}

/**
 * UUID Request-ID Middleware (Layer 2)
 */
function requestTracing(req, res, next) {
  const requestId = uuidv4();
  req.requestId = requestId;
  // Also expose to response headers for the frontend to log if needed
  res.setHeader('X-Request-ID', requestId);
  next();
}

/**
 * Input Sanitizer (Layer 2)
 * Strips null bytes, control characters, and shell-escape sequences from body strings
 */
function inputSanitizer(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  next();
}

function sanitizeObject(obj) {
  for (const key in obj) {
    if (typeof obj[key] === 'string') {
      // Strip null bytes
      let sanitized = obj[key].replace(/\0/g, '');
      
      // Strip common shell escape sequences like $(), ``, ;
      sanitized = sanitized.replace(/(\$\(.*?\)|`.*?`|;|\|\||&&)/g, '');
      
      // Optional: use xss package to sanitize standard HTML script injection
      sanitized = xss(sanitized);

      // Enforce 500 character limit server-side as backup
      if (sanitized.length > 500) {
        sanitized = sanitized.substring(0, 500);
      }
      
      obj[key] = sanitized;
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  }
}

/**
 * Server-to-Server HMAC-SHA256 Verification (Layer 2)
 * Strictly for internal Webhooks from n8n, NOT for the React frontend
 */
const INTERNAL_HMAC_SECRET = process.env.INTERNAL_HMAC_SECRET || 'hanger_internal_webhook_secret';

function verifyInternalHMAC(req, res, next) {
  const signature = req.headers['x-hanger-signature'];
  
  if (!signature) {
    return res.status(401).json({ error: 'Missing HMAC signature' });
  }

  // Stringify the body to generate the hash (in a real app, use raw body buffer)
  const payload = JSON.stringify(req.body);
  const expectedSignature = crypto
    .createHmac('sha256', INTERNAL_HMAC_SECRET)
    .update(payload)
    .digest('hex');

  if (signature === expectedSignature) {
    next();
  } else {
    res.status(401).json({ error: 'Invalid HMAC signature' });
  }
}

module.exports = {
  ipAllowlist,
  requestTracing,
  inputSanitizer,
  verifyInternalHMAC
};
