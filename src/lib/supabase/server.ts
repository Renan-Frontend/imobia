import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  REMEMBER_COOKIE,
  authSessionMaxAge,
  isRememberEnabled,
} from "@/lib/auth/remember";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export async function createClient(options?: { remember?: boolean }) {
  const env = getSupabasePublicEnv();
  if (!env) {
    throw new Error(
      "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  const cookieStore = await cookies();
  const remember =
    options?.remember ??
    isRememberEnabled(cookieStore.get(REMEMBER_COOKIE)?.value);

  return createServerClient(env.url, env.anonKey, {
    cookieOptions: {
      maxAge: authSessionMaxAge(remember),
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options: cookieOpts }) => {
            cookieStore.set(name, value, cookieOpts);
          });
        } catch {
          // Chamado de Server Component — middleware renova sessão.
        }
      },
    },
  });
}
