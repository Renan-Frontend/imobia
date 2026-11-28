"use client";

import { useActionState, useState } from "react";
import { CreditCard, Lock, QrCode, Receipt } from "lucide-react";
import {
  completeSignupWizard,
  type AuthState,
} from "@/server/actions/auth";
import { AUTH_BTN_CLASS, AUTH_FIELD_CLASS } from "@/components/auth/auth-styles";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import type { SignupWizardData } from "@/components/auth/signup-types";
import { getPlan } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

const initial: AuthState = { ok: false };

type PayMethod = "card" | "pix" | "boleto";

export function SignupStepPayment({
  data,
  nextPath,
  onBack,
  onChangePlan,
}: {
  data: SignupWizardData;
  nextPath?: string;
  onBack: () => void;
  onChangePlan: () => void;
}) {
  const [method, setMethod] = useState<PayMethod>("card");
  const [state, action] = useActionState(completeSignupWizard, initial);
  const plan = getPlan(data.planId);

  return (
    <div className="space-y-4">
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

      <div className="flex items-center justify-between rounded-xl border border-[#D5E0DB] bg-[#F8FAF9] px-3.5 py-3">
        <div>
          <p className="text-sm font-bold text-[#0B2E22]">
            Plano {plan.name}
          </p>
          <p className="text-sm text-[#0F5C45]">
            {plan.priceLabel}
            <span className="text-[#6B7F76]">/mês</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onChangePlan}
          className="text-sm font-semibold text-[#0F5C45] hover:underline"
        >
          Alterar plano
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <PayTab
          active={method === "card"}
          onClick={() => setMethod("card")}
          icon={<CreditCard className="h-4 w-4" />}
          label="Cartão"
        />
        <PayTab
          active={method === "pix"}
          onClick={() => setMethod("pix")}
          icon={<QrCode className="h-4 w-4" />}
          label="PIX"
        />
        <PayTab
          active={method === "boleto"}
          onClick={() => setMethod("boleto")}
          icon={<Receipt className="h-4 w-4" />}
          label="Boleto"
        />
      </div>

      {method === "card" ? (
        <div className="space-y-3 rounded-xl border border-[#E6ECE9] p-3.5">
          <p className="text-xs text-[#6B7F76]">
            Campos apenas visuais — o pagamento real será integrado depois. Ao
            confirmar, sua conta é ativada com o plano escolhido.
          </p>
          <input
            placeholder="Número do cartão"
            className={cn(AUTH_FIELD_CLASS, "pl-4")}
            inputMode="numeric"
            autoComplete="off"
          />
          <input
            placeholder="Nome impresso no cartão"
            className={cn(AUTH_FIELD_CLASS, "pl-4")}
            autoComplete="off"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="MM/AA"
              className={cn(AUTH_FIELD_CLASS, "pl-4")}
              autoComplete="off"
            />
            <input
              placeholder="CVV"
              className={cn(AUTH_FIELD_CLASS, "pl-4")}
              autoComplete="off"
            />
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#C5D2CC] bg-[#F8FAF9] px-3.5 py-6 text-center text-sm text-[#3D5249]">
          {method === "pix"
            ? "No gateway futuro, o QR Code PIX aparecerá aqui."
            : "No gateway futuro, o boleto será gerado aqui."}
        </div>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="text-[#6B7F76]">Total</span>
        <span className="text-lg font-bold text-[#0B2E22]">
          {plan.priceLabel}
          <span className="text-xs font-medium text-[#6B7F76]">/mês</span>
        </span>
      </div>

      <form action={action} className="space-y-2">
        {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
        <input type="hidden" name="fullName" value={data.fullName} />
        <input type="hidden" name="email" value={data.email} />
        <input type="hidden" name="password" value={data.password} />
        <input type="hidden" name="accountType" value={data.accountType} />
        <input
          type="hidden"
          name="organizationName"
          value={data.organizationName}
        />
        <input type="hidden" name="cnpj" value={data.cnpj} />
        <input type="hidden" name="phone" value={data.phone} />
        <input type="hidden" name="planId" value={data.planId} />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-11 flex-1 rounded-xl border border-[#D5E0DB] bg-white text-sm font-semibold text-[#0B2E22] hover:bg-[#F3F5F4] sm:h-12"
          >
            Voltar
          </button>
          <FormSubmitButton
            pendingLabel="Ativando..."
            className={cn(
              "inline-flex flex-[1.6] items-center justify-center",
              AUTH_BTN_CLASS,
              "!mt-0",
            )}
          >
            <Lock className="h-4 w-4" aria-hidden />
            Confirmar e ativar conta
          </FormSubmitButton>
        </div>
      </form>
    </div>
  );
}

function PayTab({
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
        "inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-semibold sm:text-sm",
        active
          ? "border-[#0F5C45] bg-[#EAF7F0] text-[#0F5C45]"
          : "border-[#D5E0DB] bg-white text-[#3D5249]",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
