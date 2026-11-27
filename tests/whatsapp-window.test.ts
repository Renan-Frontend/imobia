import { describe, expect, it } from "vitest";
import { evaluateCustomerCareWindow } from "@/server/integrations/whatsapp/window";

describe("evaluateCustomerCareWindow", () => {
  it("abre a janela com inbound recente", () => {
    const now = new Date("2026-03-26T15:00:00.000Z");
    const inbound = new Date("2026-03-26T10:00:00.000Z");
    const result = evaluateCustomerCareWindow(inbound, now);
    expect(result.open).toBe(true);
    expect(result.expiresAt?.toISOString()).toBe("2026-03-27T10:00:00.000Z");
  });

  it("fecha após 24 horas", () => {
    const now = new Date("2026-03-27T12:00:00.000Z");
    const inbound = new Date("2026-03-26T10:00:00.000Z");
    const result = evaluateCustomerCareWindow(inbound, now);
    expect(result.open).toBe(false);
    expect(result.reason).toMatch(/24 horas/i);
  });

  it("fecha sem inbound", () => {
    const result = evaluateCustomerCareWindow(null);
    expect(result.open).toBe(false);
  });
});
