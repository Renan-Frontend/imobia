"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import type { ActionState } from "@/server/actions/properties";
import { updateOrganizationSettings } from "@/server/actions/settings";
import type { Organization } from "@/types/database";

const initial: ActionState = { ok: false };

export function OrganizationForm({
  organization,
}: {
  organization: Organization;
}) {
  const [state, action] = useActionState(updateOrganizationSettings, initial);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <p
          className={
            state.ok
              ? "rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
              : "rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="name">Nome da imobiliária</Label>
        <Input id="name" name="name" defaultValue={organization.name} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Telefone</Label>
        <Input id="phone" name="phone" defaultValue={organization.phone ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="timezone">Fuso</Label>
        <Input
          id="timezone"
          name="timezone"
          defaultValue={organization.timezone}
          required
        />
      </div>
      <p className="text-xs text-muted-foreground">Slug: {organization.slug}</p>
      <FormSubmitButton>Salvar</FormSubmitButton>
    </form>
  );
}
