"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { AUTH_BTN_CLASS } from "@/components/auth/auth-styles";
import type { SignupWizardData } from "@/components/auth/signup-types";
import { PLANS, type PlanId } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

export function SignupStepPlan({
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
  const selected = PLANS.find((p) => p.id === data.planId) ?? PLANS[1]!;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!data.planId) {
      setError("Selecione um plano para continuar.");
      return;
    }
    onContinue();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-3">
        {PLANS.map((plan) => {
          const active = data.planId === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => onChange({ planId: plan.id as PlanId })}
              className={cn(
                "relative rounded-xl border px-3 py-3.5 text-left transition",
                active
                  ? "border-[#0F5C45] bg-[#EAF7F0] shadow-[0_0_0_1px_#0F5C45]"
                  : "border-[#D5E0DB] bg-white hover:border-[#0F5C45]/40",
              )}
            >
              {plan.popular ? (
                <span className="absolute -top-2 right-2 rounded-full bg-[#0F5C45] px-2 py-0.5 text-[10px] font-bold text-white">
                  Mais popular
                </span>
              ) : null}
              <p className="text-sm font-bold text-[#0B2E22]">{plan.name}</p>
              <p className="mt-1 text-lg font-bold text-[#0F5C45]">
                {plan.priceLabel}
                <span className="text-xs font-medium text-[#6B7F76]">/mês</span>
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-[#F3F5F4] px-3.5 py-3">
        <p className="mb-2 text-sm font-semibold text-[#0B2E22]">
          Incluso no plano {selected.name}:
        </p>
        <ul className="space-y-1.5">
          {selected.features.map((feature) => (
            <li
              key={feature}
              className="flex items-center gap-2 text-sm text-[#3D5249]"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0F5C45] text-white">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              {feature}
            </li>
          ))}
        </ul>
      </div>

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
