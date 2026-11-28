"use client";

import { useState } from "react";
import { ShellLoginPanel } from "@/components/auth/shell-login-panel";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Modal, ModalContent } from "@/components/ui/modal";

type Props = ButtonProps & {
  canUse: boolean;
  nextPath?: string;
  children: React.ReactNode;
};

/** Botão de ação: se não puder usar, abre o login/paywall em modal. */
export function UsePaywallButton({
  canUse,
  nextPath,
  children,
  onClick,
  ...props
}: Props) {
  const [open, setOpen] = useState(false);

  if (canUse) {
    return (
      <Button type="button" onClick={onClick} {...props}>
        {children}
      </Button>
    );
  }

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} {...props}>
        {children}
      </Button>
      <Modal open={open} onOpenChange={setOpen}>
        <ModalContent
          bare
          title="Conta para usar"
          description="Entre ou crie uma conta para usar o painel."
        >
          <ShellLoginPanel
            nextPath={nextPath}
            reason="account_required"
            initialMode="signup"
          />
        </ModalContent>
      </Modal>
    </>
  );
}
