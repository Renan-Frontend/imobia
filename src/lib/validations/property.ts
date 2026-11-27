import { z } from "zod";

export const propertyTypeSchema = z.enum([
  "apartment",
  "house",
  "commercial",
  "land",
  "other",
]);

export const propertyStatusSchema = z.enum([
  "draft",
  "available",
  "reserved",
  "sold",
  "inactive",
]);

export const propertyFormSchema = z.object({
  title: z.string().trim().min(3, "Informe um título com ao menos 3 caracteres."),
  property_type: propertyTypeSchema,
  status: propertyStatusSchema,
  neighborhood: z.string().trim().optional().nullable(),
  city: z.string().trim().optional().nullable(),
  state: z
    .string()
    .trim()
    .max(2, "Use a UF com 2 letras.")
    .optional()
    .nullable(),
  price_brl: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || !Number.isNaN(Number(v.replace(",", "."))),
      "Preço inválido.",
    ),
  bedrooms: z.string().trim().optional(),
  bathrooms: z.string().trim().optional(),
  area_m2: z.string().trim().optional(),
  description: z.string().trim().optional().nullable(),
  external_ref: z.string().trim().optional().nullable(),
});

export type PropertyFormValues = z.infer<typeof propertyFormSchema>;

export function toPriceCents(priceBrl: string | undefined) {
  if (!priceBrl?.trim()) return null;
  const n = Number(priceBrl.replace(",", "."));
  if (Number.isNaN(n)) return null;
  return Math.round(n * 100);
}

export function toOptionalInt(value: string | undefined) {
  if (!value?.trim()) return null;
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? null : n;
}

export function toOptionalFloat(value: string | undefined) {
  if (!value?.trim()) return null;
  const n = Number(value.replace(",", "."));
  return Number.isNaN(n) ? null : n;
}
