"use client";

import { useState } from "react";
import type { AuthPanelMode } from "@/components/auth/auth-styles";
import { AuthShellLayout } from "@/components/auth/auth-shell-layout";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { LoginForm } from "@/components/auth/login-form";
import { SignupWizard } from "@/components/auth/signup-wizard";
import { UpdatePasswordForm } from "@/components/auth/update-password-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const HEADING: Partial<
  Record<AuthPanelMode, { title: string; description: string }>
> = {
  login: {
    title: "Entrar na sua conta",
    description: "Acesse seus imóveis, leads e conversas em um só lugar.",
  },
  forgot: {
    title: "Esqueceu sua senha?",
    description:
      "Sem problemas! Informe seu e-mail abaixo e enviaremos um link para redefinir sua senha.",
  },
  reset: {
    title: "Criar nova senha",
    description: "Defina sua nova senha abaixo.",
  },
};

export function ShellLoginPanel({
  nextPath,
  reason,
  initialMode,
  showClose = true,
}: {
  nextPath?: string;
  reason?: string;
  initialMode?: AuthPanelMode;
  showClose?: boolean;
}) {
  const supabaseReady = isSupabaseConfigured();
  const needsAccount = reason === "account_required";
  const [mode, setMode] = useState<AuthPanelMode>(
    initialMode ?? (needsAccount ? "signup" : "login"),
  );

  if (mode === "signup" || mode === "signup-1") {
    if (!supabaseReady) {
      return (
        <div className="rounded-[1.5rem] bg-white px-6 py-8 text-sm text-[#3D5249]">
          Configure o Supabase no <code>.env.local</code> para criar contas.
        </div>
      );
    }
    return (
      <SignupWizard
        nextPath={nextPath}
        showClose={showClose}
        onLogin={() => setMode("login")}
      />
    );
  }

  const heading = HEADING[mode] ?? HEADING.login!;

  return (
    <AuthShellLayout
      mode={mode}
      title={heading.title}
      description={heading.description}
      showClose={showClose}
      footer={
        mode === "forgot" ? (
          <div className="mt-5">
            <div className="mb-3 h-px bg-[#E6ECE9]" />
            <button
              type="button"
              className="mx-auto flex items-center justify-center gap-1 text-sm font-bold text-[#0F5C45] hover:text-[#0a4634]"
              onClick={() => setMode("login")}
            >
              ← Voltar para o login
            </button>
          </div>
        ) : mode === "login" ? (
          <div className="mt-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#E6ECE9]" />
            <p className="shrink-0 text-sm text-[#6B7F76]">
              Ainda não tem conta?{" "}
              <button
                type="button"
                className="font-bold text-[#0F5C45] hover:text-[#0a4634]"
                onClick={() => setMode("signup")}
              >
                Criar conta
              </button>
            </p>
            <span className="h-px flex-1 bg-[#E6ECE9]" />
          </div>
        ) : null
      }
    >
      {!supabaseReady ? (
        <p className="rounded-xl bg-[#F3F5F4] px-3 py-2 text-sm text-[#3D5249]">
          Configure o Supabase no <code>.env.local</code> para criar e entrar
          com conta real.
        </p>
      ) : mode === "forgot" ? (
        <ForgotPasswordForm />
      ) : mode === "reset" ? (
        <UpdatePasswordForm onBackToLogin={() => setMode("login")} />
      ) : (
        <LoginForm
          nextPath={nextPath}
          onForgotPassword={() => setMode("forgot")}
        />
      )}
    </AuthShellLayout>
  );
}
