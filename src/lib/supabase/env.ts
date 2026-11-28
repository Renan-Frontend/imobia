function isPlaceholderEnv(value: string) {
  const v = value.toLowerCase();
  return (
    v.includes("your_project") ||
    v.includes("your_anon") ||
    v.includes("your_service") ||
    v.includes("changeme") ||
    v.includes("example.com") ||
    v === "your_anon_key" ||
    v.endsWith("_server_only")
  );
}

export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  // Placeholders do .env.example não contam como configurado
  if (isPlaceholderEnv(url) || isPlaceholderEnv(anonKey)) {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured() {
  return getSupabasePublicEnv() !== null;
}

/** Service role — NEVER import from client components. */
export function getSupabaseServiceRoleKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) return null;
  return key;
}
