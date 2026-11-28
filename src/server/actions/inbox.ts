"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "@/server/actions/properties";
import { AppError, requireOrgContext } from "@/server/auth";
import { sendWhatsappTextMessage } from "@/server/integrations/whatsapp/client";
import { resolveWhatsappAccessToken } from "@/server/integrations/whatsapp/token";
import { evaluateCustomerCareWindow } from "@/server/integrations/whatsapp/window";

const sendSchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().trim().min(1, "Digite uma mensagem.").max(4096),
});

export async function sendInboxMessage(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { organizationId, user } = await requireOrgContext();

    const parsed = sendSchema.safeParse({
      conversationId: formData.get("conversation_id"),
      body: formData.get("body"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message || "Mensagem inválida.",
      };
    }

    const supabase = createAdminClient();

    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select(
        "id, status, last_message_at, whatsapp_channel_id, contacts(id, wa_id, phone)",
      )
      .eq("organization_id", organizationId)
      .eq("id", parsed.data.conversationId)
      .maybeSingle();

    if (convError) return { ok: false, message: convError.message };
    if (!conversation) return { ok: false, message: "Conversa não encontrada." };

    const contactRelation = conversation.contacts as
      | { id: string; wa_id: string | null; phone: string | null }
      | { id: string; wa_id: string | null; phone: string | null }[]
      | null;
    const contact = Array.isArray(contactRelation)
      ? contactRelation[0]
      : contactRelation;
    const toWaId = contact?.wa_id?.replace(/\D/g, "") || null;
    if (!toWaId) {
      return { ok: false, message: "Contato sem WhatsApp (wa_id)." };
    }

    if (!conversation.whatsapp_channel_id) {
      return { ok: false, message: "Conversa sem canal WhatsApp." };
    }

    const { data: channel, error: channelError } = await supabase
      .from("whatsapp_channels")
      .select("id, phone_number_id, access_token_encrypted, is_active")
      .eq("organization_id", organizationId)
      .eq("id", conversation.whatsapp_channel_id)
      .maybeSingle();

    if (channelError) return { ok: false, message: channelError.message };
    if (!channel?.is_active) {
      return { ok: false, message: "Canal WhatsApp inativo." };
    }

    const accessToken = resolveWhatsappAccessToken(
      channel.access_token_encrypted,
    );
    if (!accessToken) {
      return { ok: false, message: "Token WhatsApp ausente no canal." };
    }

    const window = evaluateCustomerCareWindow(
      conversation.last_message_at || new Date().toISOString(),
    );
    if (!window.open) {
      return {
        ok: false,
        message:
          "Janela de 24h fechada. O lead precisa mandar uma mensagem primeiro (ou use template aprovado).",
      };
    }

    const sent = await sendWhatsappTextMessage({
      phoneNumberId: channel.phone_number_id,
      accessToken,
      toWaId,
      body: parsed.data.body,
    });

    const { error: insertError } = await supabase.from("messages").insert({
      organization_id: organizationId,
      conversation_id: conversation.id,
      direction: "outbound",
      body: parsed.data.body,
      provider_message_id: sent.providerMessageId,
      ai_generated: false,
      sent_by_user_id: user.id,
    });

    if (insertError) return { ok: false, message: insertError.message };

    await supabase
      .from("conversations")
      .update({
        last_message_at: new Date().toISOString(),
        status:
          conversation.status === "closed" ? "human" : conversation.status,
      })
      .eq("id", conversation.id)
      .eq("organization_id", organizationId);

    revalidatePath(`/inbox/${conversation.id}`);
    revalidatePath("/inbox");
    return { ok: true, message: "Mensagem enviada." };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message };
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Falha ao enviar mensagem.",
    };
  }
}
