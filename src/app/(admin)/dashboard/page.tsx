import {
  Building2,
  CalendarDays,
  Inbox,
  MessagesSquare,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppError, requireOrgContext } from "@/server/auth";
import { getDashboardMetrics } from "@/server/queries";

export default async function DashboardPage() {
  try {
    const { organization, organizationId } = await requireOrgContext();
    const metrics = await getDashboardMetrics(organizationId);

    const cards = [
      {
        label: "Conversas abertas",
        value: metrics.conversationsOpen,
        icon: Inbox,
      },
      {
        label: "Leads ativos",
        value: metrics.leadsActive,
        icon: Users,
      },
      {
        label: "Imóveis disponíveis",
        value: metrics.propertiesAvailable,
        icon: Building2,
      },
      {
        label: "Visitas agendadas",
        value: metrics.appointmentsUpcoming,
        icon: CalendarDays,
      },
      {
        label: "Mensagens (7 dias)",
        value: metrics.messagesWeek,
        icon: MessagesSquare,
      },
    ];

    return (
      <div>
        <PageHeader
          title="Dashboard"
          description={`Visão operacional de ${organization.name}. Métricas filtradas pela sua organização via RLS.`}
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.label}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {card.label}
                  </CardTitle>
                  <Icon className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <p className="font-display text-3xl tabular-nums tracking-tight">
                    {card.value}
                  </p>
                </CardContent>
              </Card>
            );
          })}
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
