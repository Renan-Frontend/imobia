"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import type { ActionState } from "@/server/actions/properties";
import { upsertWhatsappChannel } from "@/server/actions/settings";
import type { WhatsappChannel } from "@/types/database";

const initial: ActionState = { ok: false };

export function WhatsappForm({
  channel,
}: {
  channel?: Omit<WhatsappChannel, "access_token_encrypted"> | null;
}) {
  const [state, action] = useActionState(upsertWhatsappChannel, initial);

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
        <Label htmlFor="phone_number_id">Phone Number ID</Label>
        <Input
          id="phone_number_id"
          name="phone_number_id"
          defaultValue={channel?.phone_number_id ?? ""}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="waba_id">WABA ID</Label>
        <Input
          id="waba_id"
          name="waba_id"
          defaultValue={channel?.waba_id ?? ""}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="display_phone">Telefone exibido</Label>
        <Input
          id="display_phone"
          name="display_phone"
          defaultValue={channel?.display_phone ?? ""}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="access_token">Access token (somente servidor)</Label>
        <Input
          id="access_token"
          name="access_token"
          type="password"
          autoComplete="off"
          placeholder={channel ? "•••••••• (deixe em branco para manter)" : ""}
        />
        <p className="text-xs text-muted-foreground">
          O token nunca é exibido de volta na interface e não usa prefixo
          NEXT_PUBLIC_.
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={channel?.is_active ?? true}
        />
        Canal ativo
      </label>
      <FormSubmitButton>Salvar canal</FormSubmitButton>
    </form>
  );
}
