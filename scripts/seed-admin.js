const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

// Read either EXPO_PUBLIC_* env names (used by app) or fallback to SUPABASE_* names
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing SUPABASE credentials. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY (or SUPABASE_URL / SUPABASE_ANON_KEY).');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

function hashSecretNode(secret) {
  const salt = 'secure-election-2026';
  return crypto.createHash('sha256').update(`${salt}:${secret}`).digest('base64');
}

async function seed() {
  // Dev/test credentials (change these for production)
  const creds = {
    pin13: '1234567890123', // 13-digit
    pin6: '654321',         // 6-digit
    master: 'M@sterPwd11',  // 11-character
    name: 'Dev Admin',
  };

  const row = {
    id: 1,
    name: creds.name,
    pin_hash: hashSecretNode(creds.pin6),
    pin13_hash: hashSecretNode(creds.pin13),
    master_password_hash: hashSecretNode(creds.master),
    biometric_enabled: false,
    created_at: Date.now(),
  };

  const { data, error } = await supabase.from('admin').upsert(row);
  if (error) {
    console.error('Failed to write admin row:', error.message || error);
    process.exit(1);
  }

  console.log('Admin row upserted successfully. Use these test credentials to log in to the app (dev only):');
  console.log('Level 1 (13-digit PIN):', creds.pin13);
  console.log('Level 2 (6-digit PIN):', creds.pin6);
  console.log('Level 3 (11-char master password):', creds.master);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
