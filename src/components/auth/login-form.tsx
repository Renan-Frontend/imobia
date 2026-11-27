"use client";

import { useActionState } from "react";
import { signIn, type AuthState } from "@/server/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormSubmitButton } from "@/components/shared/form-submit-button";

const initial: AuthState = { ok: false };

export function LoginForm() {
  const [state, action] = useActionState(signIn, initial);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <FormSubmitButton pendingLabel="Entrando...">Entrar</FormSubmitButton>
    </form>
  );
}
