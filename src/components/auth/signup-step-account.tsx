"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import {
  AUTH_BTN_CLASS,
  AUTH_FIELD_CLASS,
} from "@/components/auth/auth-styles";
import {
  PASSWORD_RULES,
  type PasswordRuleKey,
} from "@/components/auth/password-rules";
import type { SignupWizardData } from "@/components/auth/signup-types";
import { cn } from "@/lib/utils";

export function SignupStepAccount({
  data,
  onChange,
  onContinue,
  onLogin,
}: {
  data: SignupWizardData;
  onChange: (patch: Partial<SignupWizardData>) => void;
  onContinue: () => void;
  onLogin: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checks = useMemo(
    () =>
      Object.fromEntries(
        PASSWORD_RULES.map((r) => [r.key, r.test(data.password)]),
      ) as Record<PasswordRuleKey, boolean>,
    [data.password],
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (data.fullName.trim().length < 2) {
      setError("Informe seu nome completo.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (!PASSWORD_RULES.every((r) => r.test(data.password))) {
      setError("A senha ainda não atende aos requisitos.");
      return;
    }
    onContinue();
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      {error ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <Field label="Nome completo" htmlFor="wiz-full-name">
        <IconLeft icon={<User className="h-4 w-4" />} />
        <input
          id="wiz-full-name"
          value={data.fullName}
          onChange={(e) => onChange({ fullName: e.target.value })}
          placeholder="Digite seu nome completo"
          className={cn(AUTH_FIELD_CLASS, "pr-4")}
          autoComplete="name"
          required
        />
      </Field>

      <Field label="E-mail" htmlFor="wiz-email">
        <IconLeft icon={<Mail className="h-4 w-4" />} />
        <input
          id="wiz-email"
          type="email"
          value={data.email}
          onChange={(e) => onChange({ email: e.target.value })}
          placeholder="Digite seu e-mail"
          className={cn(AUTH_FIELD_CLASS, "pr-4")}
          autoComplete="email"
          required
        />
      </Field>

      <Field label="Senha" htmlFor="wiz-password">
        <IconLeft icon={<Lock className="h-4 w-4" />} />
        <input
          id="wiz-password"
          type={showPassword ? "text" : "password"}
          value={data.password}
          onChange={(e) => onChange({ password: e.target.value })}
          placeholder="Digite sua senha"
          className={AUTH_FIELD_CLASS}
          autoComplete="new-password"
          required
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7A8F86] hover:bg-black/5"
          aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </Field>

      <div className="rounded-xl border border-[#CDE8DA] bg-[#EAF7F0] px-3.5 py-3">
        <p className="mb-2 text-sm font-semibold text-[#0B2E22]">
          Sua senha deve conter:
        </p>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {PASSWORD_RULES.map((rule) => {
            const ok = checks[rule.key];
            return (
              <li
                key={rule.key}
                className="flex items-center gap-2 text-sm text-[#3D5249]"
              >
                <span
                  className={cn(
                    "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                    ok
                      ? "border-[#0F5C45] bg-[#0F5C45] text-white"
                      : "border-[#9BB5AA]",
                  )}
                >
                  {ok ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                </span>
                {rule.label}
              </li>
            );
          })}
        </ul>
      </div>

      <button type="submit" className={cn("inline-flex items-center justify-center", AUTH_BTN_CLASS)}>
        Continuar
        <ArrowRight className="h-4 w-4" aria-hidden />
      </button>

      <p className="pt-1 text-center text-sm text-[#6B7F76]">
        Já tem uma conta?{" "}
        <button
          type="button"
          className="font-bold text-[#0F5C45] hover:text-[#0a4634]"
          onClick={onLogin}
        >
          Entrar
        </button>
      </p>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-[#0B2E22]">
        {label}
      </label>
      <div className="relative">{children}</div>
    </div>
  );
}

function IconLeft({ icon }: { icon: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A8F86]">
      {icon}
    </span>
  );
}
