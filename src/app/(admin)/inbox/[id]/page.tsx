import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AutoRefresh } from "@/components/inbox/auto-refresh";
import { MessageComposer } from "@/components/inbox/message-composer";
import { MessageThread } from "@/components/inbox/message-thread";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { ConversationStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { isNextControlFlowError } from "@/lib/next-errors";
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
        <AutoRefresh
          intervalMs={2000}
          organizationId={access.organizationId}
        />
        <PageHeader
          title={title}
          description={
            contact?.phone || contact?.wa_id
              ? `WhatsApp · ${contact.phone || contact.wa_id} · atualiza na hora`
              : "Thread da conversa · atualiza na hora"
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
          <CardContent className="space-y-4 p-4 sm:p-6">
            <MessageThread messages={thread.messages} />
            <MessageComposer conversationId={thread.conversation.id} />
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
