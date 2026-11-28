"use client";

import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Modal, ModalContent } from "@/components/ui/modal";
import { ShellLoginPanel } from "@/components/auth/shell-login-panel";
import { cn } from "@/lib/utils";

export function GuestLoginButton({
  nextPath,
  label = "Entrar",
  title = "Entrar",
  description = "Crie sua conta ou entre para usar o ImobIA de verdade.",
  className,
  variant = "default",
  size = "default",
  endIcon,
  initialMode = "signup",
  "aria-label": ariaLabel,
}: {
  nextPath?: string;
  label?: string;
  title?: string;
  description?: string;
  className?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  endIcon?: React.ReactNode;
  initialMode?: "signup" | "login";
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={cn(className)}
        aria-label={ariaLabel}
        onClick={() => setOpen(true)}
      >
        {label}
        {endIcon}
      </Button>
      <Modal open={open} onOpenChange={setOpen}>
        <ModalContent bare title={title} description={description}>
          <ShellLoginPanel
            nextPath={nextPath}
            reason="account_required"
            initialMode={initialMode}
          />
        </ModalContent>
      </Modal>
    </>
  );
}
