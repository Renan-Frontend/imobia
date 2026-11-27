import { z } from "zod";

export const organizationSettingsSchema = z.object({
  name: z.string().trim().min(2, "Nome obrigatório."),
  phone: z.string().trim().optional().nullable(),
  timezone: z.string().trim().min(1),
});

export const whatsappChannelSchema = z.object({
  phone_number_id: z.string().trim().min(3, "Phone Number ID obrigatório."),
  waba_id: z.string().trim().min(3, "WABA ID obrigatório."),
  display_phone: z.string().trim().optional().nullable(),
  access_token: z.string().trim().optional().nullable(),
  is_active: z.boolean().default(true),
});

export const aiSettingsSchema = z.object({
  system_prompt: z
    .string()
    .trim()
    .min(20, "Prompt muito curto.")
    .max(8000, "Prompt muito longo."),
  model: z.string().trim().min(1),
  temperature: z.coerce.number().min(0).max(2),
  handoff_keywords: z.string().trim(),
  is_enabled: z.boolean(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("E-mail inválido."),
  role: z.enum(["admin", "agent"]),
});
