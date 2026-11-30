const jwt = require('jsonwebtoken');
const express = require('express');

// In a real app, this should be in .env
const JWT_SECRET = process.env.JWT_SECRET || 'hanger_super_secret_jwt_key_2026';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'hanger_super_secret_refresh_key_2026';

// Expirations
const ACCESS_TOKEN_EXPIRY = '30m'; // 30 minutes
const REFRESH_TOKEN_EXPIRY = '8h'; // 8 hours absolute shift limit

/**
 * Generate tokens for an agent
 */
function generateTokens(pcc, agentId) {
  const accessToken = jwt.sign({ pcc, agentId }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
  
  // We embed the absolute start time in the refresh token so it cannot be renewed past 8 hours
  const shiftStart = Date.now(); 
  const refreshToken = jwt.sign({ pcc, agentId, shiftStart }, JWT_REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });
  
  return { accessToken, refreshToken };
}

/**
 * Middleware to verify the short-lived JWT (Layer 1)
 */
function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1]; // Bearer <token>

    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Token expired or invalid', code: 'JWT_INVALID' });
      }

      // JWT is bound to PCC
      req.user = user; // { pcc, agentId, iat, exp }
      next();
    });
  } else {
    res.status(401).json({ error: 'Authorization header missing' });
  }
}

/**
 * Auth Router for login and silent refresh
 */
const authRouter = express.Router();

authRouter.post('/login', (req, res) => {
  const { username, password, pcc } = req.body;
  // Mock authentication logic
  if (username && pcc) {
    const { accessToken, refreshToken } = generateTokens(pcc, username);
    
    // Set secure HttpOnly cookie for the refresh token
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // true if TLS is active
      sameSite: 'strict',
      maxAge: 8 * 60 * 60 * 1000 // 8 hours
    });

    res.json({ success: true, accessToken, agent: { username, pcc } });
  } else {
    res.status(401).json({ error: 'Invalid credentials or PCC' });
  }
});

authRouter.post('/refresh', (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  
  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided' });
  }

  jwt.verify(refreshToken, JWT_REFRESH_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Refresh token expired. Shift over.' });
    }

    // Check if the absolute 8-hour shift limit has been breached
    const shiftDuration = Date.now() - user.shiftStart;
    const eightHours = 8 * 60 * 60 * 1000;
    
    if (shiftDuration >= eightHours) {
      res.clearCookie('refreshToken');
      return res.status(403).json({ error: 'Absolute 8-hour shift limit reached. Please re-authenticate manually.' });
    }

    // Issue a new 30-minute access token, but keep the original shiftStart
    const newAccessToken = jwt.sign(
      { pcc: user.pcc, agentId: user.agentId }, 
      JWT_SECRET, 
      { expiresIn: ACCESS_TOKEN_EXPIRY }
    );

    res.json({ success: true, accessToken: newAccessToken });
  });
});

module.exports = {
  authenticateJWT,
  authRouter
};
