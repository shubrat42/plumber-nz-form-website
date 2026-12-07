import { createClient } from "@supabase/supabase-js";

/**
 * Browser client used only to upload files to pre-signed Storage URLs.
 * It carries the public anon key; Row Level Security still applies.
 */
export function getSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("File uploads are not configured for this deployment.");
  }

  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
