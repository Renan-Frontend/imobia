/**
 * Rotas que o visitante pode abrir com dados de demonstração.
 * O restante do painel exige conta autenticada (+ organização).
 */
export const GUEST_PREVIEW_PATHS = [
  "/dashboard",
  "/properties",
  "/appointments",
] as const;

export const ACCOUNT_REQUIRED_PREFIXES = [
  "/leads",
  "/inbox",
  "/team",
  "/settings",
] as const;

export function normalizePath(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname || "/";
}

export function isGuestPreviewPath(pathname: string) {
  const path = normalizePath(pathname);
  if (path === "/dashboard" || path.startsWith("/dashboard/")) return true;
  if (path === "/properties") return true;
  if (path === "/appointments" || path.startsWith("/appointments/")) return true;
  return false;
}

export function isAccountRequiredPath(pathname: string) {
  const path = normalizePath(pathname);
  if (
    ACCOUNT_REQUIRED_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  ) {
    return true;
  }
  // Detalhe / criação de imóvel: só com conta
  if (path.startsWith("/properties/")) return true;
  return false;
}

export function isAuthPage(pathname: string) {
  const path = normalizePath(pathname);
  return (
    path === "/login" ||
    path.startsWith("/login/") ||
    path === "/signup" ||
    path.startsWith("/signup/")
  );
}

/** Rotas de recuperação de senha — não redirecionar no middleware. */
export function isPasswordRecoveryPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/auth/update-password" || path.startsWith("/auth/");
}

export function isSafeInternalPath(candidate: string | null | undefined) {
  if (!candidate) return false;
  if (!candidate.startsWith("/")) return false;
  if (candidate.startsWith("//")) return false;
  if (candidate.includes("://")) return false;
  return true;
}
