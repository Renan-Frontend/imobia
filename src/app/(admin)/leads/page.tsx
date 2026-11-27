import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LeadStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrencyBRL, formatDateTime } from "@/lib/utils";
import { AppError, requireOrgContext } from "@/server/auth";
import { listLeads } from "@/server/queries";

type LeadRow = {
  id: string;
  status: string;
  source: string;
  budget_min_cents: number | null;
  budget_max_cents: number | null;
  preferred_neighborhoods: string[] | null;
  created_at: string;
  contacts: { id: string; name: string | null; phone: string | null } | null;
  properties: { id: string; title: string } | null;
};

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";

  try {
    const { organizationId } = await requireOrgContext();
    const leads = (await listLeads(organizationId, status)) as LeadRow[];

    return (
      <div>
        <PageHeader
          title="Leads"
          description="Qualificação comercial isolada por organização."
          actions={
            <div className="flex flex-wrap gap-2 text-sm">
              {[
                "all",
                "new",
                "qualifying",
                "qualified",
                "appointment",
                "won",
                "lost",
              ].map((value) => (
                <Link
                  key={value}
                  href={value === "all" ? "/leads" : `/leads?status=${value}`}
                  className={`rounded-md border px-3 py-1.5 capitalize ${
                    status === value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  {value === "all" ? "Todos" : value}
                </Link>
              ))}
            </div>
          }
        />

        {leads.length === 0 ? (
          <EmptyState
            title="Nenhum lead"
            description="Leads surgem a partir de contatos e conversas WhatsApp desta imobiliária."
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Contato</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Imóvel</th>
                      <th className="px-4 py-3 font-medium">Orçamento</th>
                      <th className="px-4 py-3 font-medium">Criado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map((lead) => (
                      <tr key={lead.id} className="border-b last:border-0">
                        <td className="px-4 py-3">
                          <div className="font-medium">
                            {lead.contacts?.name || lead.contacts?.phone || "—"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {lead.source}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <LeadStatusBadge status={lead.status} />
                        </td>
                        <td className="px-4 py-3">
                          {lead.properties?.title ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatCurrencyBRL(lead.budget_min_cents)} –{" "}
                          {formatCurrencyBRL(lead.budget_max_cents)}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDateTime(lead.created_at)}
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
          error instanceof AppError ? error.message : "Falha ao carregar leads."
        }
        retryHref="/leads"
      />
    );
  }
}
