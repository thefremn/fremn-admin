import { createBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const URL  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SVC  = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// createBrowserClient handles deduplication internally (singleton pattern)
// and stores the session in cookies so the proxy can read it server-side
export const supabase = createBrowserClient(URL, ANON);

// Admin client — server-side only, bypasses RLS
export const supabaseAdmin = createClient(URL, SVC ?? ANON);
