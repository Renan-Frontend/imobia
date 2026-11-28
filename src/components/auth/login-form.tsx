"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Info, Lock, Mail } from "lucide-react";
import { signIn, type AuthState } from "@/server/actions/auth";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import {
  AUTH_BTN_CLASS,
  AUTH_FIELD_CLASS,
} from "@/components/auth/auth-styles";
import { cn } from "@/lib/utils";

const initial: AuthState = { ok: false };

export function LoginForm({
  nextPath,
  onForgotPassword,
}: {
  nextPath?: string;
  onForgotPassword?: () => void;
}) {
  const [state, action] = useActionState(signIn, initial);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      {state.message ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.message}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="auth-email"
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
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Digite seu e-mail"
            className={AUTH_FIELD_CLASS}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="auth-password"
          className="text-sm font-semibold text-[#0B2E22]"
        >
          Senha
        </label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8F86]"
            aria-hidden
          />
          <input
            id="auth-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Digite sua senha"
            className={AUTH_FIELD_CLASS}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7A8F86] hover:bg-black/5 hover:text-[#0B2E22]"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3D5249]">
          <input
            type="checkbox"
            name="remember"
            defaultChecked
            className="size-[1.05rem] rounded border-[#C5D2CC] accent-[#0F5C45]"
          />
          <span className="font-medium">Manter-me logado</span>
          <span
            title="Mantém sua sessão neste dispositivo por mais tempo."
            className="inline-flex text-[#8A9A93]"
          >
            <Info className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">
              Mantém sua sessão neste dispositivo por mais tempo.
            </span>
          </span>
        </label>
        {onForgotPassword ? (
          <button
            type="button"
            onClick={onForgotPassword}
            className="shrink-0 text-sm font-semibold text-[#0F5C45] hover:text-[#0a4634]"
          >
            Esqueceu sua senha?
          </button>
        ) : null}
      </div>

      <FormSubmitButton
        pendingLabel="Entrando..."
        className={cn(AUTH_BTN_CLASS)}
      >
        Entrar
        <ArrowRight className="h-4 w-4" aria-hidden />
      </FormSubmitButton>
    </form>
  );
}
