"use client";

import { Check } from "lucide-react";
import type { SignupStep } from "@/components/auth/auth-styles";
import { cn } from "@/lib/utils";

const STEPS: { step: SignupStep; label: string; short: string }[] = [
  { step: 1, label: "Criar conta", short: "Conta" },
  { step: 2, label: "Seus dados", short: "Dados" },
  { step: 3, label: "Plano", short: "Plano" },
  { step: 4, label: "Pagamento", short: "Pagto" },
];

export function SignupStepper({ current }: { current: SignupStep }) {
  return (
    <ol className="mb-4 flex items-center gap-0.5 sm:mb-5 sm:gap-1.5">
      {STEPS.map((item, index) => {
        const done = item.step < current;
        const active = item.step === current;
        return (
          <li
            key={item.step}
            className="flex min-w-0 flex-1 items-center gap-0.5 sm:gap-1.5"
          >
            <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
              <span
                className={cn(
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold sm:h-7 sm:w-7 sm:text-xs",
                  done && "bg-[#0F5C45] text-white",
                  active && "bg-[#0F5C45] text-white ring-2 ring-[#0F5C45]/20 sm:ring-4",
                  !done && !active && "bg-[#E8EEEC] text-[#7A8F86]",
                )}
              >
                {done ? (
                  <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={3} />
                ) : (
                  item.step
                )}
              </span>
              <span
                className={cn(
                  "truncate text-[10px] font-semibold sm:text-xs",
                  active || done ? "text-[#0F5C45]" : "text-[#9AABA4]",
                )}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </span>
            </div>
            {index < STEPS.length - 1 ? (
              <span
                className={cn(
                  "mx-0.5 hidden h-px min-w-[6px] flex-1 sm:block",
                  item.step < current ? "bg-[#0F5C45]" : "bg-[#E0E8E4]",
                )}
                aria-hidden
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
