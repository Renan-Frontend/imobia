import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { isNextControlFlowError } from "@/lib/next-errors";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getDemoAppointments } from "@/server/demo-data";
import { listAppointments } from "@/server/queries";

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";

  try {
    const access = await getPanelAccess();
    const appointments = access.showExamples
      ? getDemoAppointments(status)
      : access.isDemoAdmin
        ? []
        : await listAppointments(access.organizationId, status);

    return (
      <div>
        <PageHeader
          title="Agenda"
          description={
            access.showExamples
              ? "Exemplos de visitas para você ver como a agenda funciona."
              : "Suas visitas reais aparecem aqui conforme forem agendadas."
          }
          actions={
            <div className="flex flex-wrap gap-2 text-sm">
              {[
                ["all", "Todos"],
                ["scheduled", "Agendadas"],
                ["completed", "Concluídas"],
                ["cancelled", "Canceladas"],
                ["no_show", "No-show"],
              ].map(([value, label]) => (
                <Link
                  key={value}
                  href={
                    value === "all"
                      ? "/appointments"
                      : `/appointments?status=${value}`
                  }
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

        {appointments.length === 0 ? (
          <EmptyState
            title="Nenhum compromisso ainda"
            description={
              access.showExamples
                ? "Exemplos aparecem para visitantes."
                : "Quando a IA ou a equipe agendar visitas, elas entram nesta lista automaticamente."
            }
          />
        ) : (
          <>
            <div className="grid gap-3 md:hidden">
              {appointments.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-border/70 bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {item.contacts?.name || item.contacts?.phone || "—"}
                        {access.showExamples ? (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            exemplo
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatDateTime(item.scheduled_at)}
                      </p>
                    </div>
                    <AppointmentStatusBadge status={item.status} />
                  </div>
                  <p className="mt-3 truncate text-sm">
                    {item.properties?.title ?? "Sem imóvel"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.location ?? "Local não informado"}
                  </p>
                </div>
              ))}
            </div>

            <Card className="hidden md:block">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Quando</th>
                        <th className="px-4 py-3 font-medium">Contato</th>
                        <th className="px-4 py-3 font-medium">Imóvel</th>
                        <th className="px-4 py-3 font-medium">Local</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((item) => (
                        <tr key={item.id} className="border-b last:border-0">
                          <td className="px-4 py-3">
                            {formatDateTime(item.scheduled_at)}
                          </td>
                          <td className="px-4 py-3">
                            {item.contacts?.name || item.contacts?.phone || "—"}
                            {access.showExamples ? (
                              <span className="ml-2 text-xs text-muted-foreground">
                                exemplo
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            {item.properties?.title ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.location ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <AppointmentStatusBadge status={item.status} />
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
          error instanceof AppError
            ? error.message
            : "Falha ao carregar agenda."
        }
        retryHref="/appointments"
      />
    );
  }
}
