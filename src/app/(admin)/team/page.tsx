import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { AppError, requireOrgContext } from "@/server/auth";
import { listTeam } from "@/server/queries";

export default async function TeamPage() {
  try {
    const { organizationId, organization } = await requireOrgContext();
    const members = await listTeam(organizationId);

    return (
      <div>
        <PageHeader
          title="Equipe"
          description={`Membros de ${organization.name}. Convites por e-mail entram em uma fase seguinte; aqui listamos memberships reais do Supabase.`}
        />

        {members.length === 0 ? (
          <EmptyState
            title="Nenhum membro"
            description="Associe usuários em organization_members para esta organização."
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
