import Link from "next/link";
import { AutoRefresh } from "@/components/inbox/auto-refresh";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConversationStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { isNextControlFlowError } from "@/lib/next-errors";
import { formatDateTime } from "@/lib/utils";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getDemoConversations } from "@/server/demo-data";
import { listConversations } from "@/server/queries";

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";

  try {
    const access = await getPanelAccess();
    const conversations = access.showExamples
      ? getDemoConversations(status)
      : access.isDemoAdmin
        ? []
        : await listConversations(access.organizationId, status);

    const live = !access.showExamples && !access.isDemoAdmin;

    return (
      <div>
        <AutoRefresh
          intervalMs={2000}
          enabled={live}
          organizationId={live ? access.organizationId : undefined}
        />
        <PageHeader
          title="Inbox"
          description={
            access.showExamples
              ? "Exemplos de conversas para você ver o atendimento."
              : "Suas conversas reais do WhatsApp aparecem aqui · atualiza na hora."
          }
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
            title="Nenhuma conversa ainda"
            description={
              access.showExamples
                ? "Exemplos aparecem para visitantes."
                : "Assim que o canal WhatsApp receber mensagens, a fila fica pronta aqui para você e a IA."
            }
            action={
              access.canUse ? (
                <Link
                  href="/settings/whatsapp"
                  className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Conectar WhatsApp
                </Link>
              ) : null
            }
          />
        ) : (
          <>
            <div className="grid gap-3 md:hidden">
              {conversations.map((c) => (
                <Link
                  key={c.id}
                  href={`/inbox/${c.id}`}
                  className="rounded-xl border border-border/70 bg-card p-4 shadow-sm transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 font-medium">
                      {c.contacts?.name ||
                        c.contacts?.phone ||
                        ("wa_id" in (c.contacts ?? {})
                          ? (c.contacts as { wa_id?: string }).wa_id
                          : null) ||
                        "Contato"}
                      {access.showExamples ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          exemplo
                        </span>
                      ) : null}
                    </p>
                    <ConversationStatusBadge status={c.status} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatDateTime(c.last_message_at)}
                  </p>
                </Link>
              ))}
            </div>

            <Card className="hidden md:block">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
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
                              href={`/inbox/${c.id}`}
                              className="font-medium text-foreground hover:underline"
                            >
                              {c.contacts?.name ||
                                c.contacts?.phone ||
                                ("wa_id" in (c.contacts ?? {})
                                  ? (c.contacts as { wa_id?: string }).wa_id
                                  : null) ||
                                "Contato"}
                              {access.showExamples ? (
                                <span className="ml-2 text-xs text-muted-foreground">
                                  exemplo
                                </span>
                              ) : null}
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
          </>
        )}
      </div>
    );
  } catch (error) {
    if (isNextControlFlowError(error)) throw error;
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
