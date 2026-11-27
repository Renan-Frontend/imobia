import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  whatsappVerifyQuerySchema,
  whatsappWebhookPayloadSchema,
} from "@/lib/validations/whatsapp-webhook";
import {
  getWhatsappAppSecret,
  getWhatsappVerifyToken,
  verifyMetaSignature,
} from "@/server/integrations/whatsapp/signature";
import { processWhatsappWebhookPayload } from "@/server/services/inbound-whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Verificação do webhook (Meta).
 * GET /api/webhooks/whatsapp
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = whatsappVerifyQuerySchema.safeParse({
      "hub.mode": searchParams.get("hub.mode"),
      "hub.verify_token": searchParams.get("hub.verify_token"),
      "hub.challenge": searchParams.get("hub.challenge"),
    });

    if (!parsed.success) {
      return new NextResponse("Bad Request", { status: 400 });
    }

    const verifyToken = getWhatsappVerifyToken();
    if (parsed.data["hub.verify_token"] !== verifyToken) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    return new NextResponse(parsed.data["hub.challenge"], {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro na verificação";
    return new NextResponse(message, { status: 500 });
  }
}

/**
 * Recebimento de eventos WhatsApp Cloud API.
 * POST /api/webhooks/whatsapp
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  try {
    const appSecret = getWhatsappAppSecret();
    if (!verifyMetaSignature(rawBody, signature, appSecret)) {
      return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
    }

    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "invalid_json" }, { status: 400 });
    }

    const parsed = whatsappWebhookPayloadSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "invalid_payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();
    const result = await processWhatsappWebhookPayload(supabase, parsed.data);

    // Meta exige 200 rápido; erros de negócio ficam no body/logs.
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (error) {
    console.error("[whatsapp.webhook]", error);
    // Ainda respondemos 200 quando possível após assinatura válida para evitar retries infinitos
    // em falhas transitórias de config — mas erros de assinatura já retornaram 401.
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "webhook_error",
      },
      { status: 200 },
    );
  }
}
