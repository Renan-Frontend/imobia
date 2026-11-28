import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Diagnóstico sem vazar segredos.
 * GET /api/health/whatsapp?token=<WHATSAPP_VERIFY_TOKEN>
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim() ?? "";

  if (!verifyToken || token !== verifyToken) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() ?? "";
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  return NextResponse.json({
    ok: true,
    verifyTokenLength: verifyToken.length,
    appSecretConfigured: appSecret.length > 0,
    appSecretLength: appSecret.length,
    appSecretLooksHex: /^[0-9a-f]+$/i.test(appSecret),
    serviceRoleConfigured: serviceRole.length > 0,
  });
}
