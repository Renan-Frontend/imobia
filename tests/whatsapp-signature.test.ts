import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyMetaSignature } from "@/server/integrations/whatsapp/signature";

describe("verifyMetaSignature", () => {
  const secret = "test_app_secret";
  const body = '{"object":"whatsapp_business_account"}';

  it("aceita assinatura HMAC válida", () => {
    const digest = createHmac("sha256", secret).update(body, "utf8").digest("hex");
    expect(verifyMetaSignature(body, `sha256=${digest}`, secret)).toBe(true);
  });

  it("rejeita assinatura inválida", () => {
    expect(verifyMetaSignature(body, "sha256=deadbeef", secret)).toBe(false);
  });

  it("rejeita header ausente ou malformado", () => {
    expect(verifyMetaSignature(body, null, secret)).toBe(false);
    expect(verifyMetaSignature(body, "md5=abc", secret)).toBe(false);
  });
});
