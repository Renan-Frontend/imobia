/** Cookie de sessão admin local (somente para testes, sem Supabase). */
export const DEMO_ADMIN_COOKIE = "imobia_demo_admin";
export const DEMO_ADMIN_COOKIE_VALUE = "1";

export const DEMO_ADMIN_USER = {
  id: "00000000-0000-0000-0000-0000000000ad",
  email: "admin@demo.local",
};

export function isDemoAdminCookieValue(value: string | undefined | null) {
  return value === DEMO_ADMIN_COOKIE_VALUE;
}
