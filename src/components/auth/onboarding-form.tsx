"use client";

import { useActionState } from "react";
import { createOrganization, type AuthState } from "@/server/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSubmitButton } from "@/components/shared/form-submit-button";

const initial: AuthState = { ok: false };

export function OnboardingForm() {
  const [state, action] = useActionState(createOrganization, initial);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="organizationName">Nome da imobiliária</Label>
        <Input
          id="organizationName"
          name="organizationName"
          type="text"
          placeholder="Ex.: Horizonte Imóveis"
          minLength={2}
          required
        />
      </div>
      <FormSubmitButton pendingLabel="Criando...">
        Criar imobiliária
      </FormSubmitButton>
    </form>
  );
}
