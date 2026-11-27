import { describe, expect, it } from "vitest";
import {
  isTextMessage,
  whatsappVerifyQuerySchema,
  whatsappWebhookPayloadSchema,
} from "@/lib/validations/whatsapp-webhook";

describe("whatsapp webhook schemas", () => {
  it("valida challenge GET", () => {
    const parsed = whatsappVerifyQuerySchema.safeParse({
      "hub.mode": "subscribe",
      "hub.verify_token": "token",
      "hub.challenge": "12345",
    });
    expect(parsed.success).toBe(true);
  });

  it("extrai mensagem de texto e phone_number_id", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                metadata: {
                  phone_number_id: "phone_number_id_horizon_test",
                },
                contacts: [
                  {
                    wa_id: "5511911111111",
                    profile: { name: "Mariana" },
                  },
                ],
                messages: [
                  {
                    from: "5511911111111",
                    id: "wamid.horizon.inbound.99",
                    timestamp: "1710000000",
                    type: "text",
                    text: { body: "Oi, tem apto em Pinheiros?" },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const parsed = whatsappWebhookPayloadSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const change = parsed.data.entry[0]?.changes[0]?.value;
    expect(change?.metadata.phone_number_id).toBe(
      "phone_number_id_horizon_test",
    );
    const message = change?.messages?.[0];
    expect(message && isTextMessage(message)).toBe(true);
    if (message && isTextMessage(message)) {
      expect(message.text.body).toContain("Pinheiros");
    }
  });

  it("aceita statuses sem messages (skipped no processor)", () => {
    const parsed = whatsappWebhookPayloadSchema.safeParse({
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "x" },
                statuses: [{ id: "wamid.x", status: "delivered" }],
              },
            },
          ],
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });
});
