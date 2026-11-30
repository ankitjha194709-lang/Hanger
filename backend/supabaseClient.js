require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || 'https://your-project-url.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'your-anon-key';

// Warning: For this mock setup we are using the anon key without RLS (Row Level Security). 
// In a real production environment, you should use a service role key for backend operations 
// or implement proper RLS policies in Supabase.
const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;
