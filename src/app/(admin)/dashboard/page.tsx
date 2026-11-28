import Link from "next/link";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { AiTopLeads } from "@/components/dashboard/ai-top-leads";
import {
  KpiCards,
  PropertiesAvailableHint,
} from "@/components/dashboard/kpi-cards";
import { PipelineCard } from "@/components/dashboard/pipeline-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { RecentLeadsTable } from "@/components/dashboard/recent-leads-table";
import { Button } from "@/components/ui/button";
import { isNextControlFlowError } from "@/lib/next-errors";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getDemoDashboardOverview } from "@/server/demo-data";
import { getDashboardOverview } from "@/server/queries";

function emptyDashboardOverview() {
  return {
    kpis: {
      totalLeads: 0,
      activeConversations: 0,
      conversionRate: 0,
      appointmentsUpcoming: 0,
      propertiesAvailable: 0,
      messagesWeek: 0,
      leadsDelta: { current: 0, previous: 0 },
      conversationsDelta: { current: 0, previous: 0 },
      appointmentsDelta: { current: 0, previous: 0 },
    },
    pipeline: { new: 0, qualifying: 0, qualified: 0, appointment: 0 },
    pipelineValueCents: 0,
    avgBudgetCents: null as number | null,
    highestBudgetCents: null as number | null,
    pipelineLeadCount: 0,
    aiTopLeads: [] as ReturnType<typeof getDemoDashboardOverview>["aiTopLeads"],
    recentLeads: [] as ReturnType<typeof getDemoDashboardOverview>["recentLeads"],
    recentActivity: [] as ReturnType<
      typeof getDemoDashboardOverview
    >["recentActivity"],
  };
}

export default async function DashboardPage() {
  try {
    const access = await getPanelAccess();

    const data = access.showExamples
      ? getDemoDashboardOverview()
      : access.isDemoAdmin
        ? emptyDashboardOverview()
        : await getDashboardOverview(access.organizationId);

    const isEmptyReady =
      !access.showExamples &&
      data.kpis.totalLeads === 0 &&
      data.kpis.propertiesAvailable === 0;

    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[1.65rem] tracking-tight text-foreground sm:text-3xl">
            Dashboard
          </h1>
          <p className="text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
            Visão operacional de{" "}
            <span className="font-medium text-foreground">
              {access.organization.name}
            </span>
            {access.showExamples
              ? ". Exemplos para você ver como o painel funciona."
              : ". Seu espaço — comece cadastrando imóveis e recebendo leads."}
          </p>
          {!isEmptyReady ? (
            <PropertiesAvailableHint count={data.kpis.propertiesAvailable} />
          ) : null}
        </div>

        {isEmptyReady ? (
          <EmptyState
            title="Tudo pronto para começar"
            description="Sua conta está ativa. Cadastre o primeiro imóvel, conecte o WhatsApp e deixe a IA atender. O dashboard enche conforme o uso real."
            action={
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <Link href="/properties?new=1">Cadastrar imóvel</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/settings/whatsapp">Configurar WhatsApp</Link>
                </Button>
              </div>
            }
          />
        ) : null}

        <KpiCards
          totalLeads={data.kpis.totalLeads}
          activeConversations={data.kpis.activeConversations}
          conversionRate={data.kpis.conversionRate}
          appointmentsUpcoming={data.kpis.appointmentsUpcoming}
          leadsDelta={data.kpis.leadsDelta}
          conversationsDelta={data.kpis.conversationsDelta}
          appointmentsDelta={data.kpis.appointmentsDelta}
        />

        <div className="grid gap-4 xl:grid-cols-2">
          <PipelineCard
            pipeline={data.pipeline}
            pipelineValueCents={data.pipelineValueCents}
            avgBudgetCents={data.avgBudgetCents}
            highestBudgetCents={data.highestBudgetCents}
            leadCount={data.pipelineLeadCount}
          />
          <AiTopLeads leads={data.aiTopLeads} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <RecentLeadsTable leads={data.recentLeads} />
          <RecentActivity events={data.recentActivity} />
        </div>
      </div>
    );
  } catch (error) {
    if (isNextControlFlowError(error)) throw error;
    return (
      <ErrorState
        message={
          error instanceof AppError
            ? error.message
            : "Falha ao carregar o dashboard."
        }
        retryHref="/dashboard"
      />
    );
  }
}
