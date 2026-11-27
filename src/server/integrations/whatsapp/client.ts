import "server-only";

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
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${params.phoneNumberId}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: params.toWaId,
      type: "text",
      text: {
        preview_url: false,
        body: params.body.slice(0, 4096),
      },
    }),
  });

  const raw = (await response.json()) as {
    messages?: Array<{ id?: string }>;
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(
      raw.error?.message ||
        `WhatsApp Cloud API erro HTTP ${response.status}`,
    );
  }

  const providerMessageId = raw.messages?.[0]?.id;
  if (!providerMessageId) {
    throw new Error("WhatsApp Cloud API não retornou message id.");
  }

  return { providerMessageId, raw };
}
