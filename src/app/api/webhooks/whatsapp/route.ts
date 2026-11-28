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
import { logStructured } from "@/server/observability/logger";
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
    logStructured("error", "whatsapp_verify_failed", {
      action: "whatsapp.webhook.verify",
      error: error instanceof Error ? error.message : "unknown",
    });
    // Não vaza detalhes de configuração
    return new NextResponse("Server Error", { status: 500 });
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
    // Bypass temporário de diagnóstico (sandbox). Remover após validar App Secret.
    const skipSignature = process.env.WHATSAPP_SKIP_SIGNATURE === "1";
    const appSecret = getWhatsappAppSecret();
    const signatureOk = verifyMetaSignature(rawBody, signature, appSecret);
    if (!signatureOk && !skipSignature) {
      logStructured("warn", "whatsapp_invalid_signature", {
        action: "whatsapp.webhook.signature",
        appSecretLength: appSecret.length,
        hasSignatureHeader: Boolean(signature),
      });
      return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
    }
    if (skipSignature) {
      logStructured("warn", "whatsapp_signature_skipped", {
        action: "whatsapp.webhook.signature",
        signatureOk,
        hasSignatureHeader: Boolean(signature),
      });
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

    logStructured("info", "whatsapp_webhook_processed", {
      action: "whatsapp.webhook.process",
      handled: result.handled,
      duplicates: result.duplicates,
      skipped: result.skipped,
      errorCount: result.errors.length,
    });

    // Meta exige 200; erros de negócio ficam em logs/audit.
    return NextResponse.json(
      {
        ok: true,
        handled: result.handled,
        duplicates: result.duplicates,
        skipped: result.skipped,
        // Não ecoa mensagens internas detalhadas para o caller público
        errors: result.errors.length,
      },
      { status: 200 },
    );
  } catch (error) {
    logStructured("error", "whatsapp_webhook_failed", {
      action: "whatsapp.webhook",
      error: error instanceof Error ? error.message : "webhook_error",
    });
    return NextResponse.json({ ok: false, error: "webhook_error" }, { status: 200 });
  }
}
