"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  signupPanelMode,
  type SignupStep,
} from "@/components/auth/auth-styles";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { SignupStepper } from "@/components/auth/signup-stepper";
import { SignupStepAccount } from "@/components/auth/signup-step-account";
import { SignupStepOrg } from "@/components/auth/signup-step-org";
import { SignupStepPlan } from "@/components/auth/signup-step-plan";
import { SignupStepPayment } from "@/components/auth/signup-step-payment";
import {
  INITIAL_SIGNUP_DATA,
  type SignupWizardData,
} from "@/components/auth/signup-types";
import { ModalClose } from "@/components/ui/modal";

const TITLES: Record<SignupStep, { title: string; description: string }> = {
  1: {
    title: "Criar sua conta",
    description: "Preencha os dados abaixo para começar a usar o ImobiA.",
  },
  2: {
    title: "Dados da sua imobiliária",
    description: "Informe as informações para personalizar sua conta.",
  },
  3: {
    title: "Escolha seu plano",
    description: "Selecione o plano que melhor se adapta ao seu negócio.",
  },
  4: {
    title: "Pagamento",
    description: "Revise o plano e ative sua conta ImobiA.",
  },
};

export function SignupWizard({
  nextPath,
  onLogin,
  showClose = true,
}: {
  nextPath?: string;
  onLogin: () => void;
  showClose?: boolean;
}) {
  const [step, setStep] = useState<SignupStep>(1);
  const [data, setData] = useState<SignupWizardData>(INITIAL_SIGNUP_DATA);
  const heading = TITLES[step];

  function patch(partial: Partial<SignupWizardData>) {
    setData((prev) => ({ ...prev, ...partial }));
  }

  return (
    <div className="flex h-full max-h-[min(860px,90vh)] overflow-hidden rounded-[1.5rem] bg-[#00251d] lg:rounded-[1.75rem]">
      <AuthBrandPanel mode={signupPanelMode(step)} />

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-white px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-7">
        <div className="mb-3 flex items-center gap-2 lg:hidden">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F5C45] text-[#50E3A4]">
            <span className="text-xs font-bold">I</span>
          </span>
          <span className="text-sm font-semibold text-[#0B2E22]">ImobIA</span>
        </div>

        {showClose ? (
          <ModalClose className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-[#7A8F86] transition hover:bg-[#F3F5F4] hover:text-[#0B2E22] sm:right-4 sm:top-4">
            <X className="h-5 w-5" />
            <span className="sr-only">Fechar</span>
          </ModalClose>
        ) : null}

        <SignupStepper current={step} />

        <div className="mb-4 pr-8">
          <h3 className="text-xl font-bold tracking-tight text-[#0B2E22] sm:text-[1.35rem]">
            {heading.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#6B7F76]">
            {heading.description}
          </p>
        </div>

        <div className="flex flex-1 flex-col">
          {step === 1 ? (
            <SignupStepAccount
              data={data}
              onChange={patch}
              onContinue={() => setStep(2)}
              onLogin={onLogin}
            />
          ) : null}
          {step === 2 ? (
            <SignupStepOrg
              data={data}
              onChange={patch}
              onContinue={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          ) : null}
          {step === 3 ? (
            <SignupStepPlan
              data={data}
              onChange={patch}
              onContinue={() => setStep(4)}
              onBack={() => setStep(2)}
            />
          ) : null}
          {step === 4 ? (
            <SignupStepPayment
              data={data}
              nextPath={nextPath}
              onBack={() => setStep(3)}
              onChangePlan={() => setStep(3)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
