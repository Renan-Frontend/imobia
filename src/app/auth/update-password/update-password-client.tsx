"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { UpdatePasswordForm } from "@/components/auth/update-password-form";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type Status = "loading" | "ready" | "error";

export function UpdatePasswordClient() {
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function prepareRecoverySession() {
      if (!isSupabaseConfigured()) {
        if (!cancelled) {
          setStatus("error");
          setMessage("Supabase não configurado.");
        }
        return;
      }

      const supabase = createClient();

      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          url.searchParams.delete("code");
          window.history.replaceState({}, "", url.pathname);
        } else if (url.hash.includes("access_token")) {
          const params = new URLSearchParams(url.hash.replace(/^#/, ""));
          const access_token = params.get("access_token");
          const refresh_token = params.get("refresh_token");
          if (access_token && refresh_token) {
            const { error } = await supabase.auth.setSession({
              access_token,
              refresh_token,
            });
            if (error) throw error;
            window.history.replaceState({}, "", url.pathname);
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          if (!cancelled) {
            setStatus("error");
            setMessage(
              "Link inválido ou expirado. Solicite uma nova redefinição de senha.",
            );
          }
          return;
        }

        if (!cancelled) setStatus("ready");
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setMessage(
            err instanceof Error
              ? err.message
              : "Não foi possível validar o link de redefinição.",
          );
        }
      }
    }

    void prepareRecoverySession();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex min-h-svh items-center justify-center bg-[#04140e] px-3 py-6 sm:px-4 sm:py-8">
      <div className="flex h-full w-full max-w-[960px] max-h-[min(860px,90vh)] overflow-hidden rounded-[1.5rem] bg-[#00251d] shadow-[0_25px_80px_-12px_rgba(0,0,0,0.55)] lg:rounded-[1.75rem]">
        <AuthBrandPanel mode="reset" />
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-white px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-7">
          <div className="mb-3 flex items-center gap-2 lg:hidden">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F5C45] text-[#50E3A4]">
              <span className="text-xs font-bold">I</span>
            </span>
            <span className="text-sm font-semibold text-[#0B2E22]">ImobIA</span>
          </div>

          <div className="mb-4">
            <h1 className="text-xl font-bold tracking-tight text-[#0B2E22] sm:text-[1.35rem]">
              Criar nova senha
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-[#6B7F76]">
              Defina sua nova senha abaixo.
            </p>
          </div>

          {status === "loading" ? (
            <p className="rounded-xl bg-[#F3F5F4] px-3 py-2 text-sm text-[#3D5249]">
              Validando link de redefinição...
            </p>
          ) : null}

          {status === "error" ? (
            <div className="space-y-4">
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                {message}
              </p>
              <Link
                href="/dashboard"
                className="inline-flex text-sm font-bold text-[#0F5C45] hover:text-[#0a4634]"
              >
                ← Voltar para o login
              </Link>
            </div>
          ) : null}

          {status === "ready" ? (
            <UpdatePasswordForm
              onBackToLogin={() => {
                window.location.href = "/dashboard";
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
