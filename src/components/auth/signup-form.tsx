"use client";

import { useActionState, useMemo, useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Shield,
  User,
  UserPlus,
} from "lucide-react";
import { signUp, type AuthState } from "@/server/actions/auth";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import {
  AUTH_BTN_CLASS,
  AUTH_FIELD_CLASS,
} from "@/components/auth/auth-styles";
import {
  PASSWORD_RULES,
  type PasswordRuleKey,
} from "@/components/auth/password-rules";
import { cn } from "@/lib/utils";

const initial: AuthState = { ok: false };

export function SignupForm({ nextPath }: { nextPath?: string }) {
  const [state, action] = useActionState(signUp, initial);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const checks = useMemo(
    () =>
      Object.fromEntries(
        PASSWORD_RULES.map((r) => [r.key, r.test(password)]),
      ) as Record<PasswordRuleKey, boolean>,
    [password],
  );

  return (
    <form action={action} className="space-y-3.5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      {state.message ? (
        <p
          className={cn(
            "rounded-xl px-3 py-2 text-sm",
            state.ok
              ? "bg-emerald-50 text-emerald-900"
              : "bg-red-50 text-red-700",
          )}
        >
          {state.message}
        </p>
      ) : null}

      <Field label="Nome completo" htmlFor="signup-full-name">
        <IconLeft icon={<User className="h-4 w-4" />} />
        <input
          id="signup-full-name"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          placeholder="Digite seu nome completo"
          className={cn(AUTH_FIELD_CLASS, "pr-4")}
        />
      </Field>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="E-mail" htmlFor="signup-email">
          <IconLeft icon={<Mail className="h-4 w-4" />} />
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Digite seu e-mail"
            className={cn(AUTH_FIELD_CLASS, "pr-4")}
          />
        </Field>
        <Field label="Telefone (opcional)" htmlFor="signup-phone">
          <IconLeft icon={<Phone className="h-4 w-4" />} />
          <input
            id="signup-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="(62) 99999-9999"
            className={cn(AUTH_FIELD_CLASS, "pr-4")}
          />
        </Field>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Senha" htmlFor="signup-password">
          <IconLeft icon={<Lock className="h-4 w-4" />} />
          <input
            id="signup-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Digite sua senha"
            className={AUTH_FIELD_CLASS}
          />
          <ToggleEye
            show={showPassword}
            onToggle={() => setShowPassword((v) => !v)}
          />
        </Field>
        <Field label="Confirmar senha" htmlFor="signup-confirm">
          <IconLeft icon={<Lock className="h-4 w-4" />} />
          <input
            id="signup-confirm"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="Confirme sua senha"
            className={AUTH_FIELD_CLASS}
          />
          <ToggleEye
            show={showConfirm}
            onToggle={() => setShowConfirm((v) => !v)}
          />
        </Field>
      </div>

      <div className="rounded-xl border border-[#CDE8DA] bg-[#EAF7F0] px-3.5 py-3">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#0B2E22]">
          <Shield className="h-4 w-4 text-[#0F5C45]" aria-hidden />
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
                      : "border-[#9BB5AA] bg-transparent",
                  )}
                  aria-hidden
                >
                  {ok ? (
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  ) : null}
                </span>
                {rule.label}
              </li>
            );
          })}
        </ul>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-snug text-[#3D5249]">
        <input
          type="checkbox"
          name="acceptTerms"
          required
          className="mt-0.5 size-[1.05rem] shrink-0 rounded border-[#C5D2CC] accent-[#0F5C45]"
        />
        <span>
          Li e concordo com os{" "}
          <a
            href="/termos"
            className="font-bold text-[#0F5C45] hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            Termos de Uso
          </a>{" "}
          e a{" "}
          <a
            href="/privacidade"
            className="font-bold text-[#0F5C45] hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            Política de Privacidade
          </a>{" "}
          do ImobiA.
        </span>
      </label>

      <FormSubmitButton pendingLabel="Criando..." className={AUTH_BTN_CLASS}>
        <UserPlus className="h-4 w-4" aria-hidden />
        Criar conta
      </FormSubmitButton>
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

function ToggleEye({
  show,
  onToggle,
}: {
  show: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7A8F86] hover:bg-black/5 hover:text-[#0B2E22]"
      aria-label={show ? "Ocultar senha" : "Mostrar senha"}
    >
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );
}
