"use client";

import { X } from "lucide-react";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import type { AuthPanelMode } from "@/components/auth/auth-styles";
import { ModalClose } from "@/components/ui/modal";
import { cn } from "@/lib/utils";

/** Layout compartilhado dos modais de auth — painel só em lg+. */
export function AuthShellLayout({
  mode,
  title,
  description,
  showClose = true,
  children,
  footer,
  className,
}: {
  mode: AuthPanelMode;
  title: string;
  description?: string;
  showClose?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-full max-h-[min(860px,90vh)] overflow-hidden rounded-[1.5rem] bg-[#00251d] lg:rounded-[1.75rem]",
        className,
      )}
    >
      <AuthBrandPanel mode={mode} />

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

        <div className="mb-4 pr-8">
          <h3 className="text-xl font-bold tracking-tight text-[#0B2E22] sm:text-[1.35rem]">
            {title}
          </h3>
          {description ? (
            <p className="mt-1 text-sm leading-relaxed text-[#6B7F76]">
              {description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col">{children}</div>
        {footer}
      </div>
    </div>
  );
}
