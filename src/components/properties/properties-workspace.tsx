"use client";

import { useMemo, useState } from "react";
import { UsePaywallButton } from "@/components/auth/use-paywall-button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PropertyStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal, ModalContent } from "@/components/ui/modal";
import { formatCurrencyBRL } from "@/lib/utils";
import type { Property } from "@/types/database";

type Props = {
  properties: Property[];
  canManage: boolean;
  canUse: boolean;
  showExamples: boolean;
  status: string;
  q: string;
  initialOpenId?: string | null;
  initialNew?: boolean;
};

export function PropertiesWorkspace({
  properties,
  canManage,
  canUse,
  showExamples,
  status,
  q,
  initialOpenId = null,
  initialNew = false,
}: Props) {
  const initialProperty = useMemo(
    () => properties.find((p) => p.id === initialOpenId) ?? null,
    [properties, initialOpenId],
  );
  const [selected, setSelected] = useState<Property | null>(initialProperty);
  const [creating, setCreating] = useState(
    Boolean(initialNew && canManage && canUse),
  );

  return (
    <div>
      <PageHeader
        title="Imóveis"
        description={
          showExamples
            ? "Exemplos de catálogo para você ver como a IA e o time usam os imóveis."
            : "Cadastre seus imóveis — este catálogo alimenta o assistente e a equipe."
        }
        actions={
          canManage ? (
            <UsePaywallButton
              canUse={canUse}
              nextPath="/properties?new=1"
              onClick={() => setCreating(true)}
            >
              Novo imóvel
            </UsePaywallButton>
          ) : null
        }
      />

      <form className="mb-4 flex flex-col gap-2 sm:flex-row" method="get">
        <Input
          name="q"
          placeholder="Buscar por título, bairro ou cidade"
          defaultValue={q}
          className="sm:max-w-sm"
        />
        <select
          name="status"
          defaultValue={status}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">Todos os status</option>
          <option value="draft">Rascunho</option>
          <option value="available">Disponível</option>
          <option value="reserved">Reservado</option>
          <option value="sold">Vendido</option>
          <option value="inactive">Inativo</option>
        </select>
        <Button type="submit" variant="secondary">
          Filtrar
        </Button>
      </form>

      {properties.length === 0 ? (
        <EmptyState
          title="Nenhum imóvel ainda"
          description={
            showExamples
              ? "Exemplos aparecem para quem está só explorando."
              : "Comece pelo primeiro cadastro. Com o catálogo pronto, a IA já consegue sugerir opções no WhatsApp."
          }
          action={
            canManage ? (
              <UsePaywallButton
                canUse={canUse}
                nextPath="/properties?new=1"
                onClick={() => setCreating(true)}
              >
                Cadastrar primeiro imóvel
              </UsePaywallButton>
            ) : null
          }
        />
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {properties.map((property) => (
              <button
                key={property.id}
                type="button"
                onClick={() => setSelected(property)}
                className="rounded-xl border border-border/70 bg-card p-4 text-left shadow-sm transition-colors hover:bg-muted/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium leading-snug">
                      {property.title}
                      {showExamples ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          exemplo
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {[property.neighborhood, property.city, property.state]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                  </div>
                  <PropertyStatusBadge status={property.status} />
                </div>
                <p className="mt-3 text-sm font-semibold tabular-nums">
                  {formatCurrencyBRL(property.price_cents)}
                </p>
              </button>
            ))}
          </div>

          <Card className="hidden md:block">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Título</th>
                      <th className="px-4 py-3 font-medium">Local</th>
                      <th className="px-4 py-3 font-medium">Preço</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {properties.map((property) => (
                      <tr key={property.id} className="border-b last:border-0">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="text-left font-medium hover:underline"
                            onClick={() => setSelected(property)}
                          >
                            {property.title}
                            {showExamples ? (
                              <span className="ml-2 text-xs font-normal text-muted-foreground">
                                exemplo
                              </span>
                            ) : null}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {[property.neighborhood, property.city, property.state]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </td>
                        <td className="px-4 py-3">
                          {formatCurrencyBRL(property.price_cents)}
                        </td>
                        <td className="px-4 py-3">
                          <PropertyStatusBadge status={property.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <ModalContent
          title={selected?.title ?? "Imóvel"}
          description={
            showExamples
              ? "Exemplo de detalhe — só para entender o produto."
              : "Detalhe do imóvel no seu catálogo."
          }
        >
          {selected ? (
            <div className="space-y-3 text-sm">
              <p>
                <span className="text-muted-foreground">Status: </span>
                <PropertyStatusBadge status={selected.status} />
              </p>
              <p>
                <span className="text-muted-foreground">Local: </span>
                {[selected.neighborhood, selected.city, selected.state]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </p>
              <p>
                <span className="text-muted-foreground">Preço: </span>
                {formatCurrencyBRL(selected.price_cents)}
              </p>
              <p>
                <span className="text-muted-foreground">Área: </span>
                {selected.area_m2 ? `${selected.area_m2} m²` : "—"}
              </p>
              <p>
                <span className="text-muted-foreground">Dorms / banheiros: </span>
                {selected.bedrooms ?? "—"} / {selected.bathrooms ?? "—"}
              </p>
              {selected.description ? (
                <p className="rounded-lg bg-muted/40 p-3 text-muted-foreground">
                  {selected.description}
                </p>
              ) : null}
              {canManage ? (
                <UsePaywallButton
                  canUse={canUse}
                  nextPath="/properties"
                  onClick={() => undefined}
                >
                  Editar imóvel
                </UsePaywallButton>
              ) : null}
            </div>
          ) : null}
        </ModalContent>
      </Modal>

      <Modal open={creating} onOpenChange={setCreating}>
        <ModalContent
          title="Novo imóvel"
          description="Espaço pronto para o primeiro cadastro da sua imobiliária."
        >
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              Com a conta ativa, este é o ponto de partida do catálogo. Quando o
              Supabase estiver ligado, o formulário salva de verdade na sua
              organização.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreating(false)}
            >
              Fechar
            </Button>
          </div>
        </ModalContent>
      </Modal>
    </div>
  );
}
