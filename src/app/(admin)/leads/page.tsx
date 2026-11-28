import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LeadStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { isNextControlFlowError } from "@/lib/next-errors";
import { formatCurrencyBRL, formatDateTime } from "@/lib/utils";
import { getPanelAccess } from "@/server/auth-gate";
import { AppError } from "@/server/auth";
import { getDemoLeads } from "@/server/demo-data";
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
    const access = await getPanelAccess();
    const leads = (
      access.showExamples
        ? getDemoLeads(status)
        : access.isDemoAdmin
          ? []
          : await listLeads(access.organizationId, status)
    ) as LeadRow[];

    return (
      <div>
        <PageHeader
          title="Leads"
          description={
            access.showExamples
              ? "Exemplos de leads para você ver o fluxo de qualificação."
              : "Seus leads reais aparecem aqui conforme o WhatsApp e a IA trabalham."
          }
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
            title={
              access.showExamples ? "Nenhum lead" : "Nenhum lead ainda"
            }
            description={
              access.showExamples
                ? "Leads de exemplo aparecem para visitantes."
                : "Conecte o WhatsApp e aguarde as primeiras conversas — ou revise o assistente IA. Este espaço já está pronto."
            }
            action={
              access.canUse ? (
                <ButtonLink href="/settings/whatsapp">
                  Configurar WhatsApp
                </ButtonLink>
              ) : null
            }
          />
        ) : (
          <>
            <div className="grid gap-3 md:hidden">
              {leads.map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-xl border border-border/70 bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {lead.contacts?.name || lead.contacts?.phone || "—"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {lead.source}
                        {access.showExamples ? " · exemplo" : ""}
                      </p>
                    </div>
                    <LeadStatusBadge status={lead.status} />
                  </div>
                  <p className="mt-3 truncate text-sm text-muted-foreground">
                    {lead.properties?.title ?? "Sem imóvel"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="tabular-nums text-foreground">
                      {formatCurrencyBRL(lead.budget_min_cents)} –{" "}
                      {formatCurrencyBRL(lead.budget_max_cents)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(lead.created_at)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <Card className="hidden md:block">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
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
                              {lead.contacts?.name ||
                                lead.contacts?.phone ||
                                "—"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {lead.source}
                              {access.showExamples ? " · exemplo" : ""}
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
          </>
        )}
      </div>
    );
  } catch (error) {
    if (isNextControlFlowError(error)) throw error;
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

function ButtonLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
    >
      {children}
    </Link>
  );
}
