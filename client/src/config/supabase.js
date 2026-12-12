import { createClient } from '@supabase/supabase-js';

const API_SUFFIX = /\/(rest|auth|storage|realtime|functions)\/v1$/i;

/**
 * `createClient` appends `/auth/v1/...` and `/rest/v1/...` to this value, so a
 * pasted project URL carrying a trailing slash or an API path produces requests
 * like `https://x.supabase.co/rest/v1/auth/v1/signup`, which PostgREST rejects
 * with PGRST125 "Invalid path specified in request URL".
 */
export function normalizeSupabaseUrl(raw) {
  const value = (raw || '').trim();
  if (!value) return '';
  return value.replace(/\/+$/, '').replace(API_SUFFIX, '').replace(/\/+$/, '');
}

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseUrl = normalizeSupabaseUrl(rawUrl);
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabaseSchema = import.meta.env.VITE_SUPABASE_SCHEMA || 'dev_hub';

if (rawUrl && rawUrl !== supabaseUrl) {
  console.warn(
    `[supabase] VITE_SUPABASE_URL should be the bare project URL (${supabaseUrl}), not "${rawUrl}".`
  );
}

export const isCloudEnabled = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isCloudEnabled
  ? createClient(supabaseUrl, supabaseAnonKey, {
      db: { schema: supabaseSchema },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        flowType: 'pkce',
      },
    })
  : null;
