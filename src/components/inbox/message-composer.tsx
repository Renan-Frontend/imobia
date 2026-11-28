"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/server/actions/properties";
import { sendInboxMessage } from "@/server/actions/inbox";

const initial: ActionState = { ok: false };

export function MessageComposer({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(sendInboxMessage, initial);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <form ref={formRef} action={action} className="space-y-3 border-t border-border/70 pt-4">
      <input type="hidden" name="conversation_id" value={conversationId} />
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
      <Textarea
        name="body"
        required
        rows={3}
        placeholder="Escreva uma mensagem para o WhatsApp..."
        className="min-h-[88px] resize-y"
      />
      <div className="flex justify-end">
        <FormSubmitButton pendingLabel="Enviando...">Enviar</FormSubmitButton>
      </div>
    </form>
  );
}
