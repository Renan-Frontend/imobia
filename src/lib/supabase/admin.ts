import "server-only";

import { createClient } from "@supabase/supabase-js";
import {
  getSupabasePublicEnv,
  getSupabaseServiceRoleKey,
} from "@/lib/supabase/env";

/**
 * Cliente com service_role — SOMENTE servidor (webhooks/jobs).
 * Sempre filtre por organization_id resolvido explicitamente.
 */
export function createAdminClient() {
  const env = getSupabasePublicEnv();
  const serviceKey = getSupabaseServiceRoleKey();

  if (!env || !serviceKey) {
    throw new Error(
      "Supabase admin requer NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no servidor.",
    );
  }

  return createClient(env.url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
