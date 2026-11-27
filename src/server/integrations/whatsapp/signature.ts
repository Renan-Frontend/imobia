import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export function getWhatsappAppSecret() {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!secret) {
    throw new Error("WHATSAPP_APP_SECRET não configurado no servidor.");
  }
  return secret;
}

export function getWhatsappVerifyToken() {
  const token = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!token) {
    throw new Error("WHATSAPP_VERIFY_TOKEN não configurado no servidor.");
  }
  return token;
}

/**
 * Valida X-Hub-Signature-256 da Meta (HMAC SHA-256 do raw body).
 */
export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string,
): boolean {
  if (!signatureHeader?.startsWith("sha256=")) {
    return false;
  }

  const expected = createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  const received = signatureHeader.slice("sha256=".length);

  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(received, "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, receivedBuf);
}
