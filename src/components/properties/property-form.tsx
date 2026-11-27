"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import type { ActionState } from "@/server/actions/properties";
import type { Property } from "@/types/database";

const initial: ActionState = { ok: false };

export function PropertyForm({
  property,
  action,
}: {
  property?: Property;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, initial);
  const priceDefault =
    property?.price_cents != null ? String(property.price_cents / 100) : "";

  return (
    <form action={formAction} className="space-y-5">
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

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">Título</Label>
          <Input
            id="title"
            name="title"
            required
            defaultValue={property?.title ?? ""}
            placeholder="Apto 2 dorms Pinheiros"
          />
          {state.fieldErrors?.title?.[0] ? (
            <p className="text-xs text-destructive">{state.fieldErrors.title[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="property_type">Tipo</Label>
          <select
            id="property_type"
            name="property_type"
            defaultValue={property?.property_type ?? "apartment"}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="apartment">Apartamento</option>
            <option value="house">Casa</option>
            <option value="commercial">Comercial</option>
            <option value="land">Terreno</option>
            <option value="other">Outro</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            name="status"
            defaultValue={property?.status ?? "draft"}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="draft">Rascunho</option>
            <option value="available">Disponível</option>
            <option value="reserved">Reservado</option>
            <option value="sold">Vendido</option>
            <option value="inactive">Inativo</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="neighborhood">Bairro</Label>
          <Input
            id="neighborhood"
            name="neighborhood"
            defaultValue={property?.neighborhood ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="city">Cidade</Label>
          <Input id="city" name="city" defaultValue={property?.city ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="state">UF</Label>
          <Input
            id="state"
            name="state"
            maxLength={2}
            defaultValue={property?.state ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price_brl">Preço (R$)</Label>
          <Input
            id="price_brl"
            name="price_brl"
            inputMode="decimal"
            defaultValue={priceDefault}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bedrooms">Dormitórios</Label>
          <Input
            id="bedrooms"
            name="bedrooms"
            inputMode="numeric"
            defaultValue={property?.bedrooms ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bathrooms">Banheiros</Label>
          <Input
            id="bathrooms"
            name="bathrooms"
            inputMode="numeric"
            defaultValue={property?.bathrooms ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="area_m2">Área (m²)</Label>
          <Input
            id="area_m2"
            name="area_m2"
            inputMode="decimal"
            defaultValue={property?.area_m2 ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="external_ref">Ref. externa</Label>
          <Input
            id="external_ref"
            name="external_ref"
            defaultValue={property?.external_ref ?? ""}
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="description">Descrição</Label>
          <Textarea
            id="description"
            name="description"
            defaultValue={property?.description ?? ""}
          />
        </div>
      </div>

      <FormSubmitButton>
        {property ? "Salvar alterações" : "Criar imóvel"}
      </FormSubmitButton>
    </form>
  );
}
