import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { ConversationStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { isNextControlFlowError } from "@/lib/next-errors";
import { cn, formatDateTime } from "@/lib/utils";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getConversationThread } from "@/server/queries";

export default async function InboxThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const access = await getPanelAccess();
    if (access.showExamples || access.isDemoAdmin) {
      redirect("/inbox");
    }

    const thread = await getConversationThread(access.organizationId, id);
    if (!thread) notFound();

    const contact = thread.conversation.contacts;
    const title =
      contact?.name || contact?.phone || contact?.wa_id || "Conversa";

    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <PageHeader
          title={title}
          description={
            contact?.phone || contact?.wa_id
              ? `WhatsApp · ${contact.phone || contact.wa_id}`
              : "Thread da conversa"
          }
          actions={
            <div className="flex items-center gap-2">
              <ConversationStatusBadge status={thread.conversation.status} />
              <Link
                href="/inbox"
                className="rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:bg-muted"
              >
                Voltar
              </Link>
            </div>
          }
        />

        <Card>
          <CardContent className="flex flex-col gap-3 p-4 sm:p-6">
            {thread.messages.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma mensagem nesta conversa ainda.
              </p>
            ) : (
              thread.messages.map((message) => {
                const outbound = message.direction === "outbound";
                return (
                  <div
                    key={message.id}
                    className={cn(
                      "flex w-full",
                      outbound ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm",
                        outbound
                          ? "rounded-br-md bg-primary text-primary-foreground"
                          : "rounded-bl-md border border-border/70 bg-card",
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.body}
                      </p>
                      <p
                        className={cn(
                          "mt-1.5 text-[11px]",
                          outbound
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatDateTime(message.created_at)}
                        {message.ai_generated ? " · IA" : ""}
                        {outbound ? " · enviada" : " · recebida"}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    );
  } catch (error) {
    if (isNextControlFlowError(error)) throw error;
    return (
      <ErrorState
        message={
          error instanceof AppError
            ? error.message
            : "Falha ao carregar a conversa."
        }
        retryHref={`/inbox/${id}`}
      />
    );
  }
}
