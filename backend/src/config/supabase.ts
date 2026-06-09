import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

function requireEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

const supabaseUrl = requireEnvironmentVariable('SUPABASE_URL');
const supabasePublishableKey = requireEnvironmentVariable(
  'SUPABASE_PUBLISHABLE_KEY',
);
const supabaseSecretKey = requireEnvironmentVariable('SUPABASE_SECRET_KEY');

export const supabaseAuth = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

export const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseSecretKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);
