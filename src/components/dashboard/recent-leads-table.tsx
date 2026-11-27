import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LeadStatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDateTime } from "@/lib/utils";

export function RecentLeadsTable({
  leads,
}: {
  leads: Array<{
    id: string;
    name: string;
    status: string;
    type: string;
    source: string;
    createdAt: string;
  }>;
}) {
  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Leads recentes</CardTitle>
          <CardDescription>Últimos registros desta imobiliária</CardDescription>
        </div>
        <Link
          href="/leads"
          className="text-sm font-medium text-primary hover:underline"
        >
          Ver todos
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {leads.length === 0 ? (
          <div className="px-6 pb-6">
            <EmptyState
              title="Sem leads ainda"
              description="Os leads do WhatsApp desta organização aparecerão nesta tabela."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-y bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-6 py-3 font-medium">Nome</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Intenção</th>
                  <th className="px-4 py-3 font-medium">Origem</th>
                  <th className="px-6 py-3 font-medium">Data</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} className="border-b last:border-0">
                    <td className="px-6 py-3 font-medium">{lead.name}</td>
                    <td className="px-4 py-3">
                      <LeadStatusBadge status={lead.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {lead.type}
                    </td>
                    <td className="px-4 py-3 capitalize text-muted-foreground">
                      {lead.source}
                    </td>
                    <td className="px-6 py-3 text-muted-foreground">
                      {formatDateTime(lead.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
