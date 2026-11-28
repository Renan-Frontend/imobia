"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  aiSettingsSchema,
  organizationSettingsSchema,
  whatsappChannelSchema,
} from "@/lib/validations/settings";
import {
  AppError,
  assertCanManageSettings,
  requireOrgContext,
} from "@/server/auth";
import type { ActionState } from "@/server/actions/properties";
import { assertWhatsappChannelOwnership } from "@/server/services/whatsapp-channel-guard";

export async function updateOrganizationSettings(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { organizationId, role } = await requireOrgContext();
    assertCanManageSettings(role);

    const parsed = organizationSettingsSchema.safeParse({
      name: formData.get("name"),
      phone: formData.get("phone") || null,
      timezone: formData.get("timezone"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revise os campos.",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >,
      };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("organizations")
      .update(parsed.data)
      .eq("id", organizationId);

    if (error) return { ok: false, message: error.message };

    revalidatePath("/settings");
    return { ok: true, message: "Organização atualizada." };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message };
    throw error;
  }
}

export async function upsertWhatsappChannel(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { organizationId, role } = await requireOrgContext();
    assertCanManageSettings(role);

    const parsed = whatsappChannelSchema.safeParse({
      phone_number_id: formData.get("phone_number_id"),
      waba_id: formData.get("waba_id"),
      display_phone: formData.get("display_phone") || null,
      access_token: formData.get("access_token") || null,
      is_active: formData.get("is_active") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revise os campos do WhatsApp.",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >,
      };
    }

    // service_role: token write-only via column grants quebra no PostgREST.
    // Authz fica em requireOrgContext + ownership + filtro por organization_id.
    const supabase = createAdminClient();

    // Evita upsert cego em phone_number_id (poderia colidir/sobrescrever outro tenant).
    const { data: existingByPhone, error: lookupError } = await supabase
      .from("whatsapp_channels")
      .select("id, organization_id")
      .eq("phone_number_id", parsed.data.phone_number_id)
      .maybeSingle();

    if (lookupError) return { ok: false, message: lookupError.message };

    const ownership = assertWhatsappChannelOwnership({
      requesterOrganizationId: organizationId,
      existingOrganizationId: existingByPhone?.organization_id,
    });
    if (!ownership.ok) {
      return { ok: false, message: ownership.message };
    }

    const payload: Record<string, unknown> = {
      organization_id: organizationId,
      phone_number_id: parsed.data.phone_number_id,
      waba_id: parsed.data.waba_id,
      display_phone: parsed.data.display_phone,
      is_active: parsed.data.is_active,
    };

    // Token só no servidor. Nunca retornar o token ao client nas queries.
    if (parsed.data.access_token?.trim()) {
      payload.access_token_encrypted = `enc:${parsed.data.access_token.trim()}`;
    }

    const { error } = existingByPhone
      ? await supabase
          .from("whatsapp_channels")
          .update(payload)
          .eq("id", existingByPhone.id)
          .eq("organization_id", organizationId)
      : await supabase.from("whatsapp_channels").insert(payload);

    if (error) return { ok: false, message: error.message };

    revalidatePath("/settings/whatsapp");
    return { ok: true, message: "Canal WhatsApp salvo." };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message };
    throw error;
  }
}

export async function upsertAiSettings(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { organizationId, role } = await requireOrgContext();
    assertCanManageSettings(role);

    const parsed = aiSettingsSchema.safeParse({
      system_prompt: formData.get("system_prompt"),
      model: formData.get("model"),
      temperature: formData.get("temperature"),
      handoff_keywords: formData.get("handoff_keywords"),
      is_enabled: formData.get("is_enabled") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: "Revise as configurações do assistente.",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >,
      };
    }

    const keywords = parsed.data.handoff_keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    const supabase = await createClient();
    const { error } = await supabase.from("ai_settings").upsert({
      organization_id: organizationId,
      system_prompt: parsed.data.system_prompt,
      model: parsed.data.model,
      temperature: parsed.data.temperature,
      handoff_keywords: keywords,
      is_enabled: parsed.data.is_enabled,
    });

    if (error) return { ok: false, message: error.message };

    revalidatePath("/settings/assistant");
    return { ok: true, message: "Assistente atualizado." };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message };
    throw error;
  }
}
