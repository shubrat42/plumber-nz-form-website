import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class ConfigurationError extends Error {
  constructor(message = "The enquiry service is not configured.") {
    super(message);
    this.name = "ConfigurationError";
  }
}

let adminClient: SupabaseClient | null = null;

/**
 * Server-only Supabase client using the service role key.
 * Never import this module from a client component.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new ConfigurationError(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  if (!adminClient) {
    adminClient = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        headers: { "X-Client-Info": "nz-plumber-enquiry-form" },
      },
    });
  }

  return adminClient;
}
