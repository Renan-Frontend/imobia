import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { AppError, requireOrgContext } from "@/server/auth";
import { listAppointments } from "@/server/queries";

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";

  try {
    const { organizationId } = await requireOrgContext();
    const appointments = await listAppointments(organizationId, status);

    return (
      <div>
        <PageHeader
          title="Agenda"
          description="Visitas e compromissos vinculados aos leads da organização."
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
            title="Nenhum compromisso"
            description="Quando visitas forem agendadas para leads desta imobiliária, elas aparecem nesta lista."
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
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
        )}
      </div>
    );
  } catch (error) {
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
