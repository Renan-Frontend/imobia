import { ErrorState } from "@/components/shared/error-state";
import { AiTopLeads } from "@/components/dashboard/ai-top-leads";
import {
  KpiCards,
  PropertiesAvailableHint,
} from "@/components/dashboard/kpi-cards";
import { PipelineCard } from "@/components/dashboard/pipeline-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { RecentLeadsTable } from "@/components/dashboard/recent-leads-table";
import { AppError, requireOrgContext } from "@/server/auth";
import { getDashboardOverview } from "@/server/queries";

export default async function DashboardPage() {
  try {
    const { organization, organizationId } = await requireOrgContext();
    const data = await getDashboardOverview(organizationId);

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Visão operacional de{" "}
            <span className="font-medium text-foreground">
              {organization.name}
            </span>
            . Dados isolados por organização (RLS).
          </p>
          <PropertiesAvailableHint count={data.kpis.propertiesAvailable} />
        </div>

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
