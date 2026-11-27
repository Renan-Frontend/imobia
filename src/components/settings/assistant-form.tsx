"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import type { ActionState } from "@/server/actions/properties";
import { upsertAiSettings } from "@/server/actions/settings";
import type { AiSettings } from "@/types/database";

const initial: ActionState = { ok: false };

export function AssistantForm({ settings }: { settings: AiSettings | null }) {
  const [state, action] = useActionState(upsertAiSettings, initial);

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
        <Label htmlFor="system_prompt">System prompt</Label>
        <Textarea
          id="system_prompt"
          name="system_prompt"
          className="min-h-[160px]"
          defaultValue={
            settings?.system_prompt ??
            "Você é o assistente de atendimento da imobiliária."
          }
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="model">Modelo</Label>
          <Input
            id="model"
            name="model"
            defaultValue={settings?.model ?? "gpt-4o-mini"}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="temperature">Temperature</Label>
          <Input
            id="temperature"
            name="temperature"
            type="number"
            step="0.01"
            min="0"
            max="2"
            defaultValue={settings?.temperature ?? 0.4}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="handoff_keywords">
          Palavras de handoff (separadas por vírgula)
        </Label>
        <Input
          id="handoff_keywords"
          name="handoff_keywords"
          defaultValue={
            settings?.handoff_keywords?.join(", ") ??
            "corretor, humano, atendente"
          }
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="is_enabled"
          defaultChecked={settings?.is_enabled ?? true}
        />
        Assistente habilitado
      </label>
      <FormSubmitButton>Salvar assistente</FormSubmitButton>
    </form>
  );
}
