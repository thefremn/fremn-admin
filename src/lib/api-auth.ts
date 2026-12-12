import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export interface ApiUser {
  id: string;
  email: string | null;
}

// Returns the logged-in user, or null when unauthenticated.
// Server-side only — reads the session from request cookies.
//
// Uses getClaims(): the project signs JWTs with an asymmetric key, so the
// token is verified locally against the cached JWKS instead of a round trip
// to the Supabase Auth server on every API request (getUser() did that).
export async function getApiUser(): Promise<ApiUser | null> {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
}
