// hanger/config/api-keys.js

// This file holds placeholder variables for all external API keys.
// DEMO_MODE acts as a switch between mock data and real API calls.
const config = {
  DEMO_MODE: true, // Set to false to use real APIs

  // Amadeus (Flight data, etc.)
  AMADEUS_CLIENT_ID: process.env.AMADEUS_CLIENT_ID || 'your_amadeus_client_id_here',
  AMADEUS_CLIENT_SECRET: process.env.AMADEUS_CLIENT_SECRET || 'your_amadeus_client_secret_here',

  // TBO (Travel Boutique Online)
  TBO_API_KEY: process.env.TBO_API_KEY || 'your_tbo_api_key_here',
  // Duffel (Flight data)
  DUFFEL_ACCESS_TOKEN: process.env.DUFFEL_ACCESS_TOKEN || 'your_duffel_access_token_here',

  // Sabre
  SABRE_LIVE_MODE: true, // Specific toggle for Sabre terminal
  SABRE_CLIENT_ID: process.env.SABRE_CLIENT_ID || 'your_sabre_client_id_here',
  SABRE_CLIENT_SECRET: process.env.SABRE_CLIENT_SECRET || 'your_sabre_client_secret_here',

  // Claude (Anthropic AI)
  CLAUDE_API_KEY: process.env.CLAUDE_API_KEY || 'your_claude_api_key_here',

  // WhatsApp Business API
  WHATSAPP_API_TOKEN: process.env.WHATSAPP_API_TOKEN || 'your_whatsapp_token_here',

  // JustCall
  JUSTCALL_API_KEY: process.env.JUSTCALL_API_KEY || 'your_justcall_api_key_here',

  // Resend (Emails)
  RESEND_API_KEY: process.env.RESEND_API_KEY || 'your_resend_api_key_here',

  // Stripe (Payments)
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || 'your_stripe_secret_key_here',
  STRIPE_PUBLIC_KEY: process.env.STRIPE_PUBLIC_KEY || 'your_stripe_public_key_here',

  // Supabase (PostgreSQL) - Should ideally be configured in environment variables, but placed here per instructions
  SUPABASE_URL: process.env.SUPABASE_URL || 'your_supabase_url_here',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || 'your_supabase_anon_key_here',
};

module.exports = config;
