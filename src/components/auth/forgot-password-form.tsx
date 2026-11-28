"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  AUTH_BTN_CLASS,
  AUTH_FIELD_CLASS,
} from "@/components/auth/auth-styles";
import { cn } from "@/lib/utils";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Informe um e-mail válido.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/update-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        value,
        { redirectTo },
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setSuccess(
        "Se o e-mail existir na ImobIA, enviamos o link de redefinição. Confira sua caixa de entrada.",
      );
    } catch {
      setError("Não foi possível enviar o link agora. Tente de novo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {success}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="forgot-email"
          className="text-sm font-semibold text-[#0B2E22]"
        >
          E-mail
        </label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8F86]"
            aria-hidden
          />
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Digite seu e-mail"
            className={cn(AUTH_FIELD_CLASS, "pr-4")}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className={cn(
          "inline-flex items-center justify-center disabled:pointer-events-none disabled:opacity-60",
          AUTH_BTN_CLASS,
        )}
      >
        <Send className="h-4 w-4" aria-hidden />
        {pending ? "Enviando..." : "Enviar link de redefinição"}
      </button>
    </form>
  );
}
