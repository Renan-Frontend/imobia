import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isAuthPage,
  isPasswordRecoveryPath,
  isSafeInternalPath,
} from "@/lib/auth/access";
import {
  DEMO_ADMIN_COOKIE,
  isDemoAdminCookieValue,
} from "@/lib/auth/demo-admin";
import {
  REMEMBER_COOKIE,
  authSessionMaxAge,
  isRememberEnabled,
} from "@/lib/auth/remember";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const env = getSupabasePublicEnv();
  const path = request.nextUrl.pathname;
  // Limpa cookie legado do admin de teste
  if (isDemoAdminCookieValue(request.cookies.get(DEMO_ADMIN_COOKIE)?.value)) {
    supabaseResponse.cookies.delete(DEMO_ADMIN_COOKIE);
  }

  if (path.startsWith("/api/webhooks/")) {
    return supabaseResponse;
  }

  // Primeira tela = dashboard
  if (path === "/" || path === "") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Auth pages: manda para o destino (ou dashboard). Login aparece na área protegida.
  // Recuperação de senha (/auth/*) não redireciona — a página troca o token.
  if (isAuthPage(path) && !isPasswordRecoveryPath(path)) {
    const url = request.nextUrl.clone();
    const next = request.nextUrl.searchParams.get("next");
    url.pathname = isSafeInternalPath(next) ? (next as string) : "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (!env) {
    return supabaseResponse;
  }

  const remember = isRememberEnabled(
    request.cookies.get(REMEMBER_COOKIE)?.value,
  );

  const supabase = createServerClient(env.url, env.anonKey, {
    cookieOptions: {
      maxAge: authSessionMaxAge(remember),
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  await supabase.auth.getUser();
  return supabaseResponse;
}
