/** Preferência de sessão persistente (login salvo). */
export const REMEMBER_COOKIE = "imobia_remember";

/** ~13 meses — alinhado ao refresh token longo do Supabase. */
export const REMEMBER_MAX_AGE = 60 * 60 * 24 * 400;

/** Sessão curta quando "manter login" está desmarcado. */
export const SESSION_MAX_AGE = 60 * 60 * 12;

/** Ausente = manter salvo (default). Só desliga com valor explícito `0`. */
export function isRememberEnabled(value: string | undefined | null) {
  if (value == null || value === "") return true;
  return value === "1" || value === "true";
}

export function authSessionMaxAge(remember: boolean) {
  return remember ? REMEMBER_MAX_AGE : SESSION_MAX_AGE;
}
