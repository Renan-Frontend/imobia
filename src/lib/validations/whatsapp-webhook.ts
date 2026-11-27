import { z } from "zod";

export const whatsappVerifyQuerySchema = z.object({
  "hub.mode": z.literal("subscribe"),
  "hub.verify_token": z.string().min(1),
  "hub.challenge": z.string().min(1),
});

const textMessageSchema = z.object({
  from: z.string().min(1),
  id: z.string().min(1),
  timestamp: z.string().optional(),
  type: z.literal("text"),
  text: z.object({
    body: z.string().min(1),
  }),
});

const otherMessageSchema = z
  .object({
    from: z.string().min(1),
    id: z.string().min(1),
    timestamp: z.string().optional(),
    type: z.string(),
  })
  .passthrough();

export const whatsappInboundMessageSchema = z.union([
  textMessageSchema,
  otherMessageSchema,
]);

export const whatsappWebhookPayloadSchema = z.object({
  object: z.literal("whatsapp_business_account").optional(),
  entry: z
    .array(
      z.object({
        id: z.string().optional(),
        changes: z.array(
          z.object({
            field: z.string().optional(),
            value: z.object({
              messaging_product: z.string().optional(),
              metadata: z.object({
                display_phone_number: z.string().optional(),
                phone_number_id: z.string().min(1),
              }),
              contacts: z
                .array(
                  z.object({
                    wa_id: z.string().optional(),
                    profile: z
                      .object({
                        name: z.string().optional(),
                      })
                      .optional(),
                  }),
                )
                .optional(),
              messages: z.array(whatsappInboundMessageSchema).optional(),
              statuses: z.array(z.unknown()).optional(),
            }),
          }),
        ),
      }),
    )
    .default([]),
});

export type WhatsappWebhookPayload = z.infer<
  typeof whatsappWebhookPayloadSchema
>;
export type WhatsappTextMessage = z.infer<typeof textMessageSchema>;

export function isTextMessage(
  message: z.infer<typeof whatsappInboundMessageSchema>,
): message is WhatsappTextMessage {
  return message.type === "text" && "text" in message;
}
