import { describe, expect, it } from "vitest";
import {
  createLeadArgsSchema,
  getPropertyDetailsArgsSchema,
  requestVisitArgsSchema,
  searchPropertiesArgsSchema,
  transferToAgentArgsSchema,
  updateLeadArgsSchema,
} from "@/lib/validations/ai-tools";

describe("validação de argumentos das tools IA", () => {
  it("search_properties aceita filtros válidos", () => {
    const parsed = searchPropertiesArgsSchema.safeParse({
      neighborhood: "Pinheiros",
      max_price_brl: 900000,
      limit: 3,
    });
    expect(parsed.success).toBe(true);
  });

  it("get_property_details exige UUID", () => {
    expect(
      getPropertyDetailsArgsSchema.safeParse({ property_id: "abc" }).success,
    ).toBe(false);
    expect(
      getPropertyDetailsArgsSchema.safeParse({
        property_id: "aa300000-0000-0000-0000-0000000000b1",
      }).success,
    ).toBe(true);
  });

  it("create_lead e update_lead validam status/orçamento", () => {
    expect(
      createLeadArgsSchema.safeParse({
        intent: "buy",
        budget_min_brl: 100,
        budget_max_brl: 200,
      }).success,
    ).toBe(true);

    expect(
      updateLeadArgsSchema.safeParse({
        lead_id: "aa500000-0000-0000-0000-0000000000d1",
        status: "invalid",
      }).success,
    ).toBe(false);
  });

  it("request_visit exige scheduled_at ISO", () => {
    expect(
      requestVisitArgsSchema.safeParse({
        scheduled_at: "amanhã às 15h",
      }).success,
    ).toBe(false);

    expect(
      requestVisitArgsSchema.safeParse({
        scheduled_at: "2026-03-28T18:00:00.000Z",
      }).success,
    ).toBe(true);
  });

  it("transfer_to_agent exige reason", () => {
    expect(transferToAgentArgsSchema.safeParse({ reason: "ab" }).success).toBe(
      false,
    );
    expect(
      transferToAgentArgsSchema.safeParse({
        reason: "Cliente pediu corretor humano",
      }).success,
    ).toBe(true);
  });
});
