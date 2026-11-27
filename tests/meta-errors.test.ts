import { describe, expect, it } from "vitest";
import {
  isMetaFailure,
  WhatsappSendError,
} from "@/server/integrations/whatsapp/errors";

describe("WhatsApp / Meta failures", () => {
  it("marca 429/5xx como retryable", () => {
    const rate = new WhatsappSendError("rate", 429, true);
    const server = new WhatsappSendError("server", 500, true);
    const client = new WhatsappSendError("bad token", 401, false);
    expect(rate.retryable).toBe(true);
    expect(server.retryable).toBe(true);
    expect(client.retryable).toBe(false);
  });

  it("isMetaFailure reconhece erros tipados", () => {
    expect(isMetaFailure(new WhatsappSendError("x", 500))).toBe(true);
    expect(isMetaFailure(new Error("graph.facebook.com timeout"))).toBe(true);
    expect(isMetaFailure(new Error("supabase timeout"))).toBe(false);
  });
});
