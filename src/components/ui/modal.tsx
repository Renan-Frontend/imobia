"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Modal = DialogPrimitive.Root;
const ModalTrigger = DialogPrimitive.Trigger;
const ModalClose = DialogPrimitive.Close;

function ModalContent({
  className,
  children,
  title,
  description,
  bare = false,
  showClose = true,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  title?: string;
  description?: string;
  /** Layout sem header/padding padrão — o conteúdo controla o design. */
  bare?: boolean;
  showClose?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          "fixed inset-0 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out",
          bare ? "bg-black/55" : "bg-black/40",
        )}
      />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden outline-none",
          bare
            ? "w-[min(960px,calc(100vw-1rem))] rounded-[1.5rem] border-0 bg-transparent p-0 shadow-[0_25px_80px_-12px_rgba(0,0,0,0.55)] outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 sm:w-[min(1040px,calc(100vw-1.25rem))] lg:rounded-[1.75rem]"
            : "w-[min(920px,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card shadow-2xl",
          className,
        )}
        {...props}
      >
        {bare ? (
          <>
            <DialogPrimitive.Title className="sr-only">
              {title ?? "Detalhe"}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              {description ?? "Conteúdo em modal"}
            </DialogPrimitive.Description>
            {children}
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-border/70 px-5 py-4">
              <div className="min-w-0">
                {title ? (
                  <DialogPrimitive.Title className="font-display text-xl tracking-tight">
                    {title}
                  </DialogPrimitive.Title>
                ) : (
                  <DialogPrimitive.Title className="sr-only">
                    Detalhe
                  </DialogPrimitive.Title>
                )}
                {description ? (
                  <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">
                    {description}
                  </DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">
                    Conteúdo em modal
                  </DialogPrimitive.Description>
                )}
              </div>
              {showClose ? (
                <DialogPrimitive.Close className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                  <span className="sr-only">Fechar</span>
                </DialogPrimitive.Close>
              ) : null}
            </div>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
          </>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export { Modal, ModalTrigger, ModalClose, ModalContent };
