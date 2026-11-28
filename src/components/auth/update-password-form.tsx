"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  AUTH_BTN_CLASS,
  AUTH_FIELD_CLASS,
} from "@/components/auth/auth-styles";
import {
  PASSWORD_RULES,
  type PasswordRuleKey,
} from "@/components/auth/password-rules";
import { cn } from "@/lib/utils";

export function UpdatePasswordForm({
  onBackToLogin,
}: {
  onBackToLogin?: () => void;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const checks = useMemo(
    () =>
      Object.fromEntries(
        PASSWORD_RULES.map((r) => [r.key, r.test(password)]),
      ) as Record<PasswordRuleKey, boolean>,
    [password],
  );

  const allRulesOk = PASSWORD_RULES.every((r) => checks[r.key]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!allRulesOk) {
      setError("A senha ainda não atende aos requisitos de segurança.");
      return;
    }
    if (password !== confirm) {
      setError("A confirmação não coincide com a nova senha.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setSuccess("Senha alterada com sucesso. Redirecionando...");
      window.setTimeout(() => {
        router.replace("/dashboard");
        router.refresh();
      }, 900);
    } catch {
      setError("Não foi possível alterar a senha agora. Tente de novo.");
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

      <PasswordField
        id="new-password"
        label="Nova senha"
        placeholder="Digite sua nova senha"
        value={password}
        onChange={setPassword}
        show={showPassword}
        onToggle={() => setShowPassword((v) => !v)}
        autoComplete="new-password"
      />

      <div className="rounded-xl bg-[#F3F5F4] px-3.5 py-3">
        <p className="mb-2 text-sm font-semibold text-[#0B2E22]">
          Sua senha deve conter:
        </p>
        <ul className="space-y-1.5">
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
                      : "border-[#B7C5BE] bg-transparent",
                  )}
                  aria-hidden
                >
                  {ok ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                </span>
                {rule.label}
              </li>
            );
          })}
        </ul>
      </div>

      <PasswordField
        id="confirm-password"
        label="Confirmar nova senha"
        placeholder="Confirme sua nova senha"
        value={confirm}
        onChange={setConfirm}
        show={showConfirm}
        onToggle={() => setShowConfirm((v) => !v)}
        autoComplete="new-password"
      />

      <button
        type="submit"
        disabled={pending || Boolean(success)}
        className={cn(
          "inline-flex items-center justify-center disabled:pointer-events-none disabled:opacity-60",
          AUTH_BTN_CLASS,
        )}
      >
        <Check className="h-4 w-4" aria-hidden />
        {pending ? "Alterando..." : "Alterar senha"}
      </button>

      {onBackToLogin ? (
        <div className="pt-2">
          <div className="mb-4 h-px bg-[#E6ECE9]" />
          <button
            type="button"
            onClick={onBackToLogin}
            className="mx-auto flex items-center justify-center gap-1 text-sm font-bold text-[#0F5C45] hover:text-[#0a4634]"
          >
            ← Voltar para o login
          </button>
        </div>
      ) : null}
    </form>
  );
}

function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  show,
  onToggle,
  autoComplete,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  autoComplete: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-[#0B2E22]">
        {label}
      </label>
      <div className="relative">
        <Lock
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8F86]"
          aria-hidden
        />
        <input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={AUTH_FIELD_CLASS}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7A8F86] hover:bg-black/5 hover:text-[#0B2E22]"
          aria-label={show ? "Ocultar senha" : "Mostrar senha"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
