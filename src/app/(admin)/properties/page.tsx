import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PropertyStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrencyBRL } from "@/lib/utils";
import { AppError, requireOrgContext } from "@/server/auth";
import { listProperties } from "@/server/queries";

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";
  const q = params.q ?? "";

  try {
    const { organizationId, role } = await requireOrgContext();
    const properties = await listProperties(organizationId, { status, q });
    const canManage = role === "owner" || role === "admin";

    return (
      <div>
        <PageHeader
          title="Imóveis"
          description="Catálogo da imobiliária usado pelo assistente e pelo time."
          actions={
            canManage ? (
              <Button asChild>
                <Link href="/properties/new">Novo imóvel</Link>
              </Button>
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
            title="Nenhum imóvel encontrado"
            description="Cadastre imóveis desta organização para a IA sugerir opções no WhatsApp."
            action={
              canManage ? (
                <Button asChild>
                  <Link href="/properties/new">Cadastrar imóvel</Link>
                </Button>
              ) : null
            }
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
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
                          <Link
                            href={`/properties/${property.id}`}
                            className="font-medium hover:underline"
                          >
                            {property.title}
                          </Link>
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
        )}
      </div>
    );
  } catch (error) {
    return (
      <ErrorState
        message={
          error instanceof AppError
            ? error.message
            : "Falha ao carregar imóveis."
        }
        retryHref="/properties"
      />
    );
  }
}
