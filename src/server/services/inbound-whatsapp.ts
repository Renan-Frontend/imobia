import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isTextMessage,
  type WhatsappWebhookPayload,
} from "@/lib/validations/whatsapp-webhook";
import { runImobiaAgent } from "@/server/integrations/openai/agent";
import { sendWhatsappTextMessage } from "@/server/integrations/whatsapp/client";
import { resolveWhatsappAccessToken } from "@/server/integrations/whatsapp/token";
import { evaluateCustomerCareWindow } from "@/server/integrations/whatsapp/window";

export type InboundProcessResult = {
  handled: number;
  duplicates: number;
  skipped: number;
  errors: string[];
};

type ChannelRow = {
  id: string;
  organization_id: string;
  phone_number_id: string;
  access_token_encrypted: string | null;
  is_active: boolean;
  organizations: { id: string; name: string } | null;
};

async function findChannelByPhoneNumberId(
  supabase: SupabaseClient,
  phoneNumberId: string,
): Promise<ChannelRow | null> {
  const { data, error } = await supabase
    .from("whatsapp_channels")
    .select(
      "id, organization_id, phone_number_id, access_token_encrypted, is_active, organizations(id, name)",
    )
    .eq("phone_number_id", phoneNumberId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as ChannelRow | null;
}

async function messageExists(
  supabase: SupabaseClient,
  organizationId: string,
  wamid: string,
) {
  const { data, error } = await supabase
    .from("messages")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("provider_message_id", wamid)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function processWhatsappWebhookPayload(
  supabase: SupabaseClient,
  payload: WhatsappWebhookPayload,
): Promise<InboundProcessResult> {
  const result: InboundProcessResult = {
    handled: 0,
    duplicates: 0,
    skipped: 0,
    errors: [],
  };

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      const phoneNumberId = value.metadata.phone_number_id;
      const messages = value.messages ?? [];

      if (messages.length === 0) {
        result.skipped += 1;
        continue;
      }

      let channel: ChannelRow | null = null;
      try {
        channel = await findChannelByPhoneNumberId(supabase, phoneNumberId);
      } catch (error) {
        result.errors.push(
          error instanceof Error ? error.message : "Falha ao buscar canal",
        );
        continue;
      }

      if (!channel?.organizations) {
        result.errors.push(
          `Canal não encontrado para phone_number_id=${phoneNumberId}`,
        );
        continue;
      }

      const organizationId = channel.organization_id;
      const organizationName = channel.organizations.name;
      const accessToken = resolveWhatsappAccessToken(
        channel.access_token_encrypted,
      );

      for (const message of messages) {
        try {
          if (await messageExists(supabase, organizationId, message.id)) {
            result.duplicates += 1;
            continue;
          }

          if (!isTextMessage(message)) {
            result.skipped += 1;
            // Persiste stub para dedupe do wamid mesmo em tipos não suportados
            const contactName =
              value.contacts?.find((c) => c.wa_id === message.from)?.profile
                ?.name ?? null;
            const contact = await upsertContact(
              supabase,
              organizationId,
              message.from,
              contactName,
            );
            const conversation = await getOrCreateConversation(
              supabase,
              organizationId,
              contact.id,
              channel.id,
            );
            await supabase.from("messages").insert({
              organization_id: organizationId,
              conversation_id: conversation.id,
              direction: "inbound",
              body: `[tipo não suportado: ${message.type}]`,
              provider_message_id: message.id,
              ai_generated: false,
              metadata: { type: message.type },
            });
            continue;
          }

          const contactName =
            value.contacts?.find((c) => c.wa_id === message.from)?.profile
              ?.name ?? null;
          const contact = await upsertContact(
            supabase,
            organizationId,
            message.from,
            contactName,
          );
          const conversation = await getOrCreateConversation(
            supabase,
            organizationId,
            contact.id,
            channel.id,
          );

          const inboundAt = message.timestamp
            ? new Date(Number(message.timestamp) * 1000).toISOString()
            : new Date().toISOString();

          const { error: insertError } = await supabase.from("messages").insert({
            organization_id: organizationId,
            conversation_id: conversation.id,
            direction: "inbound",
            body: message.text.body,
            provider_message_id: message.id,
            ai_generated: false,
            created_at: inboundAt,
          });

          if (insertError) {
            if (insertError.code === "23505") {
              result.duplicates += 1;
              continue;
            }
            throw new Error(insertError.message);
          }

          await supabase
            .from("conversations")
            .update({ last_message_at: inboundAt })
            .eq("id", conversation.id)
            .eq("organization_id", organizationId);

          await supabase.from("usage_events").insert({
            organization_id: organizationId,
            event_type: "whatsapp_inbound",
            quantity: 1,
            metadata: {
              wamid: message.id,
              conversation_id: conversation.id,
            },
          });

          if (conversation.status === "human") {
            result.handled += 1;
            continue;
          }

          const window = evaluateCustomerCareWindow(inboundAt);
          if (!window.open) {
            result.errors.push(
              `Janela 24h fechada para conversa ${conversation.id}`,
            );
            result.skipped += 1;
            continue;
          }

          if (!accessToken) {
            result.errors.push(
              `Token WhatsApp ausente para org ${organizationId}`,
            );
            continue;
          }

          const { data: aiSettings } = await supabase
            .from("ai_settings")
            .select("*")
            .eq("organization_id", organizationId)
            .maybeSingle();

          if (aiSettings && aiSettings.is_enabled === false) {
            result.skipped += 1;
            continue;
          }

          const history = await loadRecentHistory(
            supabase,
            organizationId,
            conversation.id,
          );

          const agent = await runImobiaAgent({
            organizationId,
            organizationName,
            contactId: contact.id,
            conversationId: conversation.id,
            leadId: conversation.lead_id,
            systemPrompt:
              aiSettings?.system_prompt ??
              "Atenda leads imobiliários com clareza.",
            model: aiSettings?.model ?? "gpt-4o-mini",
            temperature: Number(aiSettings?.temperature ?? 0.4),
            history,
            userMessage: message.text.body,
            supabase,
          });

          // Revalida janela imediatamente antes do envio
          const sendWindow = evaluateCustomerCareWindow(inboundAt);
          if (!sendWindow.open) {
            result.errors.push(
              `Envio bloqueado: janela 24h para ${conversation.id}`,
            );
            continue;
          }

          const sent = await sendWhatsappTextMessage({
            phoneNumberId: channel.phone_number_id,
            accessToken,
            toWaId: message.from,
            body: agent.replyText,
          });

          await supabase.from("messages").insert({
            organization_id: organizationId,
            conversation_id: conversation.id,
            direction: "outbound",
            body: agent.replyText,
            provider_message_id: sent.providerMessageId,
            ai_generated: true,
          });

          await supabase
            .from("conversations")
            .update({
              last_message_at: new Date().toISOString(),
              lead_id: agent.leadId ?? conversation.lead_id,
              status: agent.transferred ? "human" : conversation.status,
            })
            .eq("id", conversation.id)
            .eq("organization_id", organizationId);

          await supabase.from("usage_events").insert({
            organization_id: organizationId,
            event_type: "whatsapp_outbound",
            quantity: 1,
            metadata: {
              wamid: sent.providerMessageId,
              conversation_id: conversation.id,
              ai_generated: true,
            },
          });

          result.handled += 1;
        } catch (error) {
          result.errors.push(
            error instanceof Error
              ? error.message
              : "Erro ao processar mensagem",
          );
        }
      }
    }
  }

  return result;
}

async function upsertContact(
  supabase: SupabaseClient,
  organizationId: string,
  waId: string,
  name: string | null,
) {
  const { data: existing, error: findError } = await supabase
    .from("contacts")
    .select("id, name")
    .eq("organization_id", organizationId)
    .eq("wa_id", waId)
    .maybeSingle();

  if (findError) throw new Error(findError.message);

  if (existing) {
    if (name && !existing.name) {
      await supabase
        .from("contacts")
        .update({ name })
        .eq("id", existing.id)
        .eq("organization_id", organizationId);
    }
    return existing;
  }

  const { data, error } = await supabase
    .from("contacts")
    .insert({
      organization_id: organizationId,
      wa_id: waId,
      phone: `+${waId}`,
      name,
    })
    .select("id, name")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function getOrCreateConversation(
  supabase: SupabaseClient,
  organizationId: string,
  contactId: string,
  whatsappChannelId: string,
) {
  const { data: open, error } = await supabase
    .from("conversations")
    .select("id, status, lead_id")
    .eq("organization_id", organizationId)
    .eq("contact_id", contactId)
    .neq("status", "closed")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (open) return open;

  const { data, error: insertError } = await supabase
    .from("conversations")
    .insert({
      organization_id: organizationId,
      contact_id: contactId,
      whatsapp_channel_id: whatsappChannelId,
      status: "bot",
    })
    .select("id, status, lead_id")
    .single();

  if (insertError) throw new Error(insertError.message);
  return data;
}

async function loadRecentHistory(
  supabase: SupabaseClient,
  organizationId: string,
  conversationId: string,
) {
  const { data, error } = await supabase
    .from("messages")
    .select("direction, body, ai_generated")
    .eq("organization_id", organizationId)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) throw new Error(error.message);

  return (data ?? [])
    .reverse()
    .slice(0, -1) // exclui a mensagem inbound recém-inserida (vai como userMessage)
    .map((m) => ({
      role: (m.direction === "inbound" ? "user" : "assistant") as
        | "user"
        | "assistant",
      content: m.body,
    }));
}
