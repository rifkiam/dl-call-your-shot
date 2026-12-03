import { createClient } from "@supabase/supabase-js";

export function createServerSupabase() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isAuthorizedOperator(request: Request) {
  const expected = process.env.CALL_YOUR_SHOT_OPERATOR_PIN;
  const supplied = request.headers.get("x-operator-pin");
  return Boolean(expected && supplied && supplied === expected);
}
