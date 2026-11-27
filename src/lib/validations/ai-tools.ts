import { z } from "zod";

/** Aceita UUID canônico 8-4-4-4-12 (inclui seeds de desenvolvimento). */
export const uuidSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Deve ser um UUID válido.",
  );

export const searchPropertiesArgsSchema = z.object({
  query: z.string().trim().min(1).max(200).optional(),
  neighborhood: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  property_type: z
    .enum(["apartment", "house", "commercial", "land", "other"])
    .optional(),
  min_price_brl: z.number().nonnegative().optional(),
  max_price_brl: z.number().nonnegative().optional(),
  bedrooms: z.number().int().nonnegative().optional(),
  limit: z.number().int().min(1).max(10).optional().default(5),
});

export const getPropertyDetailsArgsSchema = z.object({
  property_id: uuidSchema,
});

export const createLeadArgsSchema = z.object({
  intent: z.string().trim().min(1).max(200).optional(),
  budget_min_brl: z.number().nonnegative().optional(),
  budget_max_brl: z.number().nonnegative().optional(),
  preferred_neighborhoods: z.array(z.string().trim().min(1)).max(10).optional(),
  property_id: uuidSchema.optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const updateLeadArgsSchema = z.object({
  lead_id: uuidSchema,
  status: z
    .enum([
      "new",
      "qualifying",
      "qualified",
      "appointment",
      "won",
      "lost",
    ])
    .optional(),
  intent: z.string().trim().min(1).max(200).optional(),
  budget_min_brl: z.number().nonnegative().optional(),
  budget_max_brl: z.number().nonnegative().optional(),
  preferred_neighborhoods: z.array(z.string().trim().min(1)).max(10).optional(),
  property_id: uuidSchema.nullable().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const requestVisitArgsSchema = z.object({
  lead_id: uuidSchema.optional(),
  property_id: uuidSchema.optional(),
  scheduled_at: z.string().datetime({ offset: true }),
  location: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const transferToAgentArgsSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});

export type SearchPropertiesArgs = z.infer<typeof searchPropertiesArgsSchema>;
export type GetPropertyDetailsArgs = z.infer<
  typeof getPropertyDetailsArgsSchema
>;
export type CreateLeadArgs = z.infer<typeof createLeadArgsSchema>;
export type UpdateLeadArgs = z.infer<typeof updateLeadArgsSchema>;
export type RequestVisitArgs = z.infer<typeof requestVisitArgsSchema>;
export type TransferToAgentArgs = z.infer<typeof transferToAgentArgsSchema>;
