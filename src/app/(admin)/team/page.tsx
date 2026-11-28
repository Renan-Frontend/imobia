import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { isNextControlFlowError } from "@/lib/next-errors";
import { formatDateTime } from "@/lib/utils";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getDemoTeam } from "@/server/demo-data";
import { listTeam } from "@/server/queries";

export default async function TeamPage() {
  try {
    const access = await getPanelAccess();
    const members = access.showExamples
      ? getDemoTeam()
      : access.isDemoAdmin
        ? [
            {
              id: "self",
              organization_id: access.organizationId,
              user_id: "você",
              role: access.role,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ]
        : await listTeam(access.organizationId);

    return (
      <div>
        <PageHeader
          title="Equipe"
          description={
            access.showExamples
              ? `Exemplos de membros em ${access.organization.name}.`
              : `Sua equipe em ${access.organization.name}. Convide pessoas quando o fluxo de convite estiver ativo.`
          }
        />

        {members.length === 0 ? (
          <EmptyState
            title="Nenhum membro"
            description="Você será o primeiro. Depois poderá convidar corretores e admins."
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">User ID</th>
                      <th className="px-4 py-3 font-medium">Papel</th>
                      <th className="px-4 py-3 font-medium">Desde</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member) => (
                      <tr key={member.id} className="border-b last:border-0">
                        <td className="px-4 py-3 font-mono text-xs">
                          {member.user_id}
                          {access.showExamples ? (
                            <span className="ml-2 font-sans text-muted-foreground">
                              · exemplo
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary" className="capitalize">
                            {member.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDateTime(member.created_at)}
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
    if (isNextControlFlowError(error)) throw error;
    return (
      <ErrorState
        message={
          error instanceof AppError ? error.message : "Falha ao carregar equipe."
        }
        retryHref="/team"
      />
    );
  }
}
