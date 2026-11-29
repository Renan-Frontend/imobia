import "server-only";

import { WhatsappSendError } from "@/server/integrations/whatsapp/errors";
import { normalizeWhatsappRecipient } from "@/server/integrations/whatsapp/phone";

const GRAPH_API_VERSION = process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v21.0";

export type SendTextResult = {
  providerMessageId: string;
  raw: unknown;
};

export async function sendWhatsappTextMessage(params: {
  phoneNumberId: string;
  accessToken: string;
  toWaId: string;
  body: string;
}): Promise<SendTextResult> {
  const to = normalizeWhatsappRecipient(params.toWaId);
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${params.phoneNumberId}/messages`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: {
          preview_url: false,
          body: params.body.slice(0, 4096),
        },
      }),
    });
  } catch (error) {
    throw new WhatsappSendError(
      error instanceof Error
        ? `WhatsApp network error: ${error.message}`
        : "WhatsApp network error",
      undefined,
      true,
    );
  }

  const raw = (await response.json()) as {
    messages?: Array<{ id?: string }>;
    error?: { message?: string; code?: number };
  };

  if (!response.ok) {
    const retryable = response.status === 429 || response.status >= 500;
    throw new WhatsappSendError(
      raw.error?.message ||
        `WhatsApp Cloud API erro HTTP ${response.status}`,
      response.status,
      retryable,
    );
  }

  const providerMessageId = raw.messages?.[0]?.id;
  if (!providerMessageId) {
    throw new WhatsappSendError(
      "WhatsApp Cloud API não retornou message id.",
      response.status,
      false,
    );
  }

  return { providerMessageId, raw };
}
