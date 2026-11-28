import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isTextMessage,
  type WhatsappWebhookPayload,
} from "@/lib/validations/whatsapp-webhook";
import { runImobiaAgent } from "@/server/integrations/openai/agent";
import { OPENAI_FALLBACK_REPLY } from "@/server/integrations/openai/errors";
import { sendWhatsappTextMessage } from "@/server/integrations/whatsapp/client";
import { WhatsappSendError } from "@/server/integrations/whatsapp/errors";
import { resolveWhatsappAccessToken } from "@/server/integrations/whatsapp/token";
import { evaluateCustomerCareWindow } from "@/server/integrations/whatsapp/window";
import { writeAuditLog } from "@/server/observability/audit";
import { logStructured } from "@/server/observability/logger";
import {
  assertWithinQuota,
  QuotaExceededError,
} from "@/server/services/quotas";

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

export type PendingInboundReply = {
  organizationId: string;
  organizationName: string;
  channel: ChannelRow;
  accessToken: string;
  contactId: string;
  conversation: { id: string; status: string; lead_id: string | null };
  fromWaId: string;
  userMessage: string;
  inboundAt: string;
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

/**
 * Grava inbound rápido (para a Inbox atualizar) e devolve jobs de resposta IA.
 */
export async function persistInboundWhatsappPayload(
  supabase: SupabaseClient,
  payload: WhatsappWebhookPayload,
): Promise<{
  result: InboundProcessResult;
  pendingReplies: PendingInboundReply[];
}> {
  const result: InboundProcessResult = {
    handled: 0,
    duplicates: 0,
    skipped: 0,
    errors: [],
  };
  const pendingReplies: PendingInboundReply[] = [];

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

          try {
            await assertWithinQuota(
              supabase,
              organizationId,
              "whatsapp_inbound",
            );
          } catch (error) {
            if (error instanceof QuotaExceededError) {
              await writeAuditLog(supabase, {
                organizationId,
                action: "quota.inbound_exceeded",
                resourceType: "conversation",
                resourceId: conversation.id,
                severity: "warn",
                metadata: { used: error.used, limit: error.limit },
              });
              result.skipped += 1;
              continue;
            }
            throw error;
          }

          await supabase.from("usage_events").insert({
            organization_id: organizationId,
            event_type: "whatsapp_inbound",
            quantity: 1,
            metadata: {
              wamid: message.id,
              conversation_id: conversation.id,
            },
          });

          result.handled += 1;

          if (conversation.status === "human") {
            continue;
          }

          const window = evaluateCustomerCareWindow(inboundAt);
          if (!window.open) {
            result.errors.push(
              `Janela 24h fechada para conversa ${conversation.id}`,
            );
            continue;
          }

          if (!accessToken) {
            result.errors.push(
              `Token WhatsApp ausente para org ${organizationId}`,
            );
            await writeAuditLog(supabase, {
              organizationId,
              action: "whatsapp.token_missing",
              resourceType: "whatsapp_channel",
              resourceId: channel.id,
              severity: "error",
            });
            continue;
          }

          pendingReplies.push({
            organizationId,
            organizationName,
            channel,
            accessToken,
            contactId: contact.id,
            conversation,
            fromWaId: message.from,
            userMessage: message.text.body,
            inboundAt,
          });
        } catch (error) {
          const messageText =
            error instanceof Error
              ? error.message
              : "Erro ao processar mensagem";
          result.errors.push(messageText);
          logStructured("error", "inbound_message_failed", {
            action: "whatsapp.inbound",
            error: messageText,
          });
        }
      }
    }
  }

  return { result, pendingReplies };
}

export async function runPendingInboundReplies(
  supabase: SupabaseClient,
  pendingReplies: PendingInboundReply[],
): Promise<InboundProcessResult> {
  const result: InboundProcessResult = {
    handled: 0,
    duplicates: 0,
    skipped: 0,
    errors: [],
  };

  for (const job of pendingReplies) {
    try {
      const { data: aiSettings } = await supabase
        .from("ai_settings")
        .select("*")
        .eq("organization_id", job.organizationId)
        .maybeSingle();

      if (aiSettings && aiSettings.is_enabled === false) {
        result.skipped += 1;
        continue;
      }

      let replyText = OPENAI_FALLBACK_REPLY;
      let agentLeadId = job.conversation.lead_id;
      let transferred = false;
      let aiGenerated = true;

      try {
        await assertWithinQuota(supabase, job.organizationId, "ai_completion");
        await assertWithinQuota(
          supabase,
          job.organizationId,
          "whatsapp_outbound",
        );

        const history = await loadRecentHistory(
          supabase,
          job.organizationId,
          job.conversation.id,
        );

        const agent = await runImobiaAgent({
          organizationId: job.organizationId,
          organizationName: job.organizationName,
          contactId: job.contactId,
          conversationId: job.conversation.id,
          leadId: job.conversation.lead_id,
          systemPrompt:
            aiSettings?.system_prompt ??
            "Atenda leads imobiliários com clareza.",
          model: aiSettings?.model ?? "gpt-4o-mini",
          temperature: Number(aiSettings?.temperature ?? 0.4),
          history,
          userMessage: job.userMessage,
          supabase,
        });

        replyText = agent.replyText;
        agentLeadId = agent.leadId ?? job.conversation.lead_id;
        transferred = agent.transferred;

        if (agent.failed) {
          await writeAuditLog(supabase, {
            organizationId: job.organizationId,
            action: "openai.fallback_reply",
            resourceType: "conversation",
            resourceId: job.conversation.id,
            severity: "error",
            metadata: { reason: agent.failureReason },
          });
        }
      } catch (error) {
        if (error instanceof QuotaExceededError) {
          replyText =
            "No momento atingimos o limite de atendimento automático deste mês. Um corretor humano pode continuar — responda 'corretor'.";
          aiGenerated = false;
          await writeAuditLog(supabase, {
            organizationId: job.organizationId,
            action: "quota.ai_or_outbound_exceeded",
            resourceType: "conversation",
            resourceId: job.conversation.id,
            severity: "warn",
            metadata: {
              kind: error.kind,
              used: error.used,
              limit: error.limit,
            },
          });
        } else {
          logStructured("error", "agent_pipeline_failed", {
            organizationId: job.organizationId,
            conversationId: job.conversation.id,
            error: error instanceof Error ? error.message : "unknown",
          });
          replyText = OPENAI_FALLBACK_REPLY;
        }
      }

      const sendWindow = evaluateCustomerCareWindow(job.inboundAt);
      if (!sendWindow.open) {
        result.errors.push(
          `Envio bloqueado: janela 24h para ${job.conversation.id}`,
        );
        continue;
      }

      let sent;
      try {
        sent = await sendWhatsappTextMessage({
          phoneNumberId: job.channel.phone_number_id,
          accessToken: job.accessToken,
          toWaId: job.fromWaId,
          body: replyText,
        });
      } catch (error) {
        if (error instanceof WhatsappSendError && error.retryable) {
          logStructured("warn", "whatsapp_send_retry", {
            organizationId: job.organizationId,
            conversationId: job.conversation.id,
            status: error.status,
          });
          sent = await sendWhatsappTextMessage({
            phoneNumberId: job.channel.phone_number_id,
            accessToken: job.accessToken,
            toWaId: job.fromWaId,
            body: replyText,
          });
        } else {
          await writeAuditLog(supabase, {
            organizationId: job.organizationId,
            action: "whatsapp.send_failed",
            resourceType: "conversation",
            resourceId: job.conversation.id,
            severity: "error",
            metadata: {
              error: error instanceof Error ? error.message : "unknown",
              status:
                error instanceof WhatsappSendError ? error.status : undefined,
            },
          });
          throw error;
        }
      }

      await supabase.from("messages").insert({
        organization_id: job.organizationId,
        conversation_id: job.conversation.id,
        direction: "outbound",
        body: replyText,
        provider_message_id: sent.providerMessageId,
        ai_generated: aiGenerated,
      });

      await supabase
        .from("conversations")
        .update({
          last_message_at: new Date().toISOString(),
          lead_id: agentLeadId,
          status: transferred ? "human" : job.conversation.status,
        })
        .eq("id", job.conversation.id)
        .eq("organization_id", job.organizationId);

      await supabase.from("usage_events").insert({
        organization_id: job.organizationId,
        event_type: "whatsapp_outbound",
        quantity: 1,
        metadata: {
          wamid: sent.providerMessageId,
          conversation_id: job.conversation.id,
          ai_generated: aiGenerated,
        },
      });

      result.handled += 1;
    } catch (error) {
      const messageText =
        error instanceof Error ? error.message : "Erro ao responder mensagem";
      result.errors.push(messageText);
      logStructured("error", "inbound_reply_failed", {
        action: "whatsapp.inbound.reply",
        error: messageText,
      });
    }
  }

  return result;
}

/** Pipeline completo (persist + reply) — usado em testes. */
export async function processWhatsappWebhookPayload(
  supabase: SupabaseClient,
  payload: WhatsappWebhookPayload,
): Promise<InboundProcessResult> {
  const { result, pendingReplies } = await persistInboundWhatsappPayload(
    supabase,
    payload,
  );
  const replies = await runPendingInboundReplies(supabase, pendingReplies);
  return {
    handled: result.handled + replies.handled,
    duplicates: result.duplicates + replies.duplicates,
    skipped: result.skipped + replies.skipped,
    errors: [...result.errors, ...replies.errors],
  };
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
