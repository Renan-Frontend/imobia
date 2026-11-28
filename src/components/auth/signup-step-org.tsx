"use client";

import { useState } from "react";
import { ArrowRight, Building2, Phone, UserRound } from "lucide-react";
import {
  AUTH_BTN_CLASS,
  AUTH_FIELD_CLASS,
} from "@/components/auth/auth-styles";
import type { SignupWizardData } from "@/components/auth/signup-types";
import { cn } from "@/lib/utils";

export function SignupStepOrg({
  data,
  onChange,
  onContinue,
  onBack,
}: {
  data: SignupWizardData;
  onChange: (patch: Partial<SignupWizardData>) => void;
  onContinue: () => void;
  onBack: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (data.organizationName.trim().length < 2) {
      setError("Informe o nome da imobiliária ou do corretor.");
      return;
    }
    if (data.phone.trim().length < 8) {
      setError("Informe um telefone válido.");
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

      <div className="space-y-1.5">
        <p className="text-sm font-semibold text-[#0B2E22]">Tipo de conta</p>
        <div className="grid grid-cols-2 gap-2">
          <TypeButton
            active={data.accountType === "agency"}
            onClick={() => onChange({ accountType: "agency" })}
            icon={<Building2 className="h-4 w-4" />}
            label="Imobiliária"
          />
          <TypeButton
            active={data.accountType === "agent"}
            onClick={() => onChange({ accountType: "agent" })}
            icon={<UserRound className="h-4 w-4" />}
            label="Corretor autônomo"
          />
        </div>
      </div>

      <Field
        label={
          data.accountType === "agency"
            ? "Nome da imobiliária"
            : "Nome profissional"
        }
        htmlFor="wiz-org-name"
      >
        <IconLeft icon={<Building2 className="h-4 w-4" />} />
        <input
          id="wiz-org-name"
          value={data.organizationName}
          onChange={(e) => onChange({ organizationName: e.target.value })}
          placeholder={
            data.accountType === "agency"
              ? "Ex.: Horizonte Imóveis"
              : "Ex.: João Silva Corretor"
          }
          className={cn(AUTH_FIELD_CLASS, "pr-4")}
          required
        />
      </Field>

      <Field label="CNPJ (opcional)" htmlFor="wiz-cnpj">
        <input
          id="wiz-cnpj"
          value={data.cnpj}
          onChange={(e) => onChange({ cnpj: e.target.value })}
          placeholder="00.000.000/0000-00"
          className={cn(AUTH_FIELD_CLASS, "pl-4 pr-4")}
        />
      </Field>

      <Field label="Telefone" htmlFor="wiz-phone">
        <IconLeft icon={<Phone className="h-4 w-4" />} />
        <input
          id="wiz-phone"
          type="tel"
          value={data.phone}
          onChange={(e) => onChange({ phone: e.target.value })}
          placeholder="(62) 99999-9999"
          className={cn(AUTH_FIELD_CLASS, "pr-4")}
          required
        />
      </Field>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="h-11 flex-1 rounded-xl border border-[#D5E0DB] bg-white text-sm font-semibold text-[#0B2E22] hover:bg-[#F3F5F4] sm:h-12"
        >
          Voltar
        </button>
        <button
          type="submit"
          className={cn(
            "inline-flex flex-[1.4] items-center justify-center",
            AUTH_BTN_CLASS,
            "!mt-0",
          )}
        >
          Continuar
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </form>
  );
}

function TypeButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition",
        active
          ? "border-[#0F5C45] bg-[#EAF7F0] text-[#0F5C45]"
          : "border-[#D5E0DB] bg-white text-[#3D5249] hover:bg-[#F3F5F4]",
      )}
    >
      {icon}
      {label}
    </button>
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
