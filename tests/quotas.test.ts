import { describe, expect, it } from "vitest";
import {
  assertWithinQuota,
  QuotaExceededError,
} from "@/server/services/quotas";

describe("assertWithinQuota", () => {
  it("permite uso abaixo do limite", async () => {
    const supabase = {
      from: (table: string) => {
        if (table === "usage_events") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  gte: async () => ({ count: 10, error: null }),
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  monthly_ai_completions: 1000,
                  monthly_whatsapp_outbound: 5000,
                  monthly_whatsapp_inbound: 10000,
                },
                error: null,
              }),
            }),
          }),
        };
      },
    };

    await expect(
      assertWithinQuota(supabase as never, "org-1", "ai_completion"),
    ).resolves.toEqual({ used: 10, limit: 1000 });
  });

  it("bloqueia quando used >= limit", async () => {
    const supabase = {
      from: (table: string) => {
        if (table === "usage_events") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  gte: async () => ({ count: 1000, error: null }),
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  monthly_ai_completions: 1000,
                  monthly_whatsapp_outbound: 5000,
                  monthly_whatsapp_inbound: 10000,
                },
                error: null,
              }),
            }),
          }),
        };
      },
    };

    await expect(
      assertWithinQuota(supabase as never, "org-1", "ai_completion"),
    ).rejects.toBeInstanceOf(QuotaExceededError);
  });
});
