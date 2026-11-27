"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  propertyFormSchema,
  toOptionalFloat,
  toOptionalInt,
  toPriceCents,
} from "@/lib/validations/property";
import { AppError, assertCanManageSettings, requireOrgContext } from "@/server/auth";

export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function createProperty(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { organizationId, role } = await requireOrgContext();
    assertCanManageSettings(role);

    const parsed = propertyFormSchema.safeParse({
      title: formData.get("title"),
      property_type: formData.get("property_type"),
      status: formData.get("status"),
      neighborhood: formData.get("neighborhood") || null,
      city: formData.get("city") || null,
      state: formData.get("state") || null,
      price_brl: formData.get("price_brl") || undefined,
      bedrooms: formData.get("bedrooms") || undefined,
      bathrooms: formData.get("bathrooms") || undefined,
      area_m2: formData.get("area_m2") || undefined,
      description: formData.get("description") || null,
      external_ref: formData.get("external_ref") || null,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revise os campos do formulário.",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >,
      };
    }

    const values = parsed.data;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("properties")
      .insert({
        organization_id: organizationId,
        title: values.title,
        property_type: values.property_type,
        status: values.status,
        neighborhood: values.neighborhood,
        city: values.city,
        state: values.state?.toUpperCase() || null,
        price_cents: toPriceCents(values.price_brl),
        bedrooms: toOptionalInt(values.bedrooms),
        bathrooms: toOptionalInt(values.bathrooms),
        area_m2: toOptionalFloat(values.area_m2),
        description: values.description,
        external_ref: values.external_ref,
      })
      .select("id")
      .single();

    if (error) {
      return { ok: false, message: error.message };
    }

    revalidatePath("/properties");
    redirect(`/properties/${data.id}`);
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function updateProperty(
  propertyId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { organizationId, role } = await requireOrgContext();
    assertCanManageSettings(role);

    const parsed = propertyFormSchema.safeParse({
      title: formData.get("title"),
      property_type: formData.get("property_type"),
      status: formData.get("status"),
      neighborhood: formData.get("neighborhood") || null,
      city: formData.get("city") || null,
      state: formData.get("state") || null,
      price_brl: formData.get("price_brl") || undefined,
      bedrooms: formData.get("bedrooms") || undefined,
      bathrooms: formData.get("bathrooms") || undefined,
      area_m2: formData.get("area_m2") || undefined,
      description: formData.get("description") || null,
      external_ref: formData.get("external_ref") || null,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revise os campos do formulário.",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >,
      };
    }

    const values = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase
      .from("properties")
      .update({
        title: values.title,
        property_type: values.property_type,
        status: values.status,
        neighborhood: values.neighborhood,
        city: values.city,
        state: values.state?.toUpperCase() || null,
        price_cents: toPriceCents(values.price_brl),
        bedrooms: toOptionalInt(values.bedrooms),
        bathrooms: toOptionalInt(values.bathrooms),
        area_m2: toOptionalFloat(values.area_m2),
        description: values.description,
        external_ref: values.external_ref,
      })
      .eq("organization_id", organizationId)
      .eq("id", propertyId);

    if (error) {
      return { ok: false, message: error.message };
    }

    revalidatePath("/properties");
    revalidatePath(`/properties/${propertyId}`);
    return { ok: true, message: "Imóvel atualizado." };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}
