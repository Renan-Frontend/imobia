import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConversationStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { AppError, requireOrgContext } from "@/server/auth";
import { listConversations } from "@/server/queries";

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";

  try {
    const { organizationId } = await requireOrgContext();
    const conversations = await listConversations(organizationId, status);

    return (
      <div>
        <PageHeader
          title="Inbox"
          description="Conversas WhatsApp da sua imobiliária. Filtre por status do atendimento."
          actions={
            <div className="flex flex-wrap gap-2 text-sm">
              {[
                ["all", "Todas"],
                ["bot", "IA"],
                ["human", "Humano"],
                ["closed", "Fechadas"],
              ].map(([value, label]) => (
                <Link
                  key={value}
                  href={value === "all" ? "/inbox" : `/inbox?status=${value}`}
                  className={`rounded-md border px-3 py-1.5 ${
                    status === value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>
          }
        />

        {conversations.length === 0 ? (
          <EmptyState
            title="Nenhuma conversa"
            description="Quando o webhook do WhatsApp receber mensagens desta organização, elas aparecerão aqui."
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Contato</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Última mensagem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {conversations.map((c) => (
                      <tr key={c.id} className="border-b last:border-0">
                        <td className="px-4 py-3">
                          <Link
                            href={`/inbox?status=${status}#${c.id}`}
                            className="font-medium text-foreground hover:underline"
                          >
                            {c.contacts?.name || c.contacts?.phone || c.contacts?.wa_id || "Contato"}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <ConversationStatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDateTime(c.last_message_at)}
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
          error instanceof AppError ? error.message : "Falha ao carregar inbox."
        }
        retryHref="/inbox"
      />
    );
  }
}
