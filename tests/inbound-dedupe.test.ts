import { describe, expect, it } from "vitest";
import { processWhatsappWebhookPayload } from "@/server/services/inbound-whatsapp";
import type { WhatsappWebhookPayload } from "@/lib/validations/whatsapp-webhook";

function payloadWithMessage(wamid: string): WhatsappWebhookPayload {
  return {
    entry: [
      {
        changes: [
          {
            value: {
              metadata: { phone_number_id: "phone_number_id_horizon_test" },
              contacts: [{ wa_id: "5511911111111", profile: { name: "Mariana" } }],
              messages: [
                {
                  from: "5511911111111",
                  id: wamid,
                  timestamp: String(Math.floor(Date.now() / 1000)),
                  type: "text",
                  text: { body: "Olá" },
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

describe("processWhatsappWebhookPayload — dedupe e tenant", () => {
  it("conta duplicate quando wamid já existe", async () => {
    const existing = new Set(["wamid.dup.1"]);

    const supabase = {
      from: (table: string) => {
        if (table === "whatsapp_channels") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: "ch-1",
                      organization_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1",
                      phone_number_id: "phone_number_id_horizon_test",
                      access_token_encrypted: "enc:token",
                      is_active: true,
                      organizations: {
                        id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1",
                        name: "Horizon",
                      },
                    },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "messages") {
          return {
            select: () => ({
              eq: (_c: string, v: string) => ({
                eq: (_c2: string, wamid: string) => ({
                  maybeSingle: async () => ({
                    data: existing.has(wamid) ? { id: "m1" } : null,
                    error: null,
                  }),
                }),
              }),
            }),
            insert: async () => ({ error: null }),
          };
        }

        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                neq: () => ({
                  order: () => ({
                    limit: () => ({
                      maybeSingle: async () => ({ data: null, error: null }),
                    }),
                  }),
                }),
                maybeSingle: async () => ({ data: null, error: null }),
                order: () => ({
                  limit: () => ({ data: [], error: null }),
                }),
              }),
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
          insert: async () => ({
            data: { id: "x" },
            error: null,
            select: () => ({
              single: async () => ({ data: { id: "x", name: null }, error: null }),
            }),
          }),
          update: () => ({
            eq: () => ({
              eq: async () => ({ error: null }),
            }),
          }),
        };
      },
    };

    const result = await processWhatsappWebhookPayload(
      supabase as never,
      payloadWithMessage("wamid.dup.1"),
    );

    expect(result.duplicates).toBe(1);
    expect(result.handled).toBe(0);
  });

  it("registra erro quando phone_number_id não mapeia tenant", async () => {
    const supabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        }),
      }),
    };

    const result = await processWhatsappWebhookPayload(
      supabase as never,
      payloadWithMessage("wamid.new.1"),
    );

    expect(result.errors.some((e) => e.includes("Canal não encontrado"))).toBe(
      true,
    );
  });
});
