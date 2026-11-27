import "server-only";

/**
 * Recupera o access token a partir do armazenamento server-side.
 * MVP: prefixo `enc:` indica valor armazenado (não enviar ao client).
 * Produção: trocar por vault/pgcrypto.
 */
export function resolveWhatsappAccessToken(
  accessTokenEncrypted: string | null | undefined,
): string | null {
  if (!accessTokenEncrypted?.trim()) return null;
  const value = accessTokenEncrypted.trim();
  if (value.startsWith("enc:")) {
    return value.slice(4) || null;
  }
  return value;
}
