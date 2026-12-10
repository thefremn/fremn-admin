import "server-only";

import { createClient } from "@supabase/supabase-js";

// Service-role Supabase client. Bypasses RLS and must only be instantiated
// on the server (server components, route handlers, server actions).
// Never import this from a "use client" module.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
      },
    }
  );
}
