import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { OrganizationForm } from "@/components/settings/organization-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppError, requireOrgContext } from "@/server/auth";

export default async function SettingsPage() {
  try {
    const { organization, role } = await requireOrgContext();
    const canManage = role === "owner" || role === "admin";

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title="Configurações"
          description="Dados da imobiliária e atalhos para canais e assistente."
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">WhatsApp</CardTitle>
              <CardDescription>
                Phone Number ID e tokens (somente servidor).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link href="/settings/whatsapp">Abrir</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assistente IA</CardTitle>
              <CardDescription>Prompt, modelo e handoff.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link href="/settings/assistant">Abrir</Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Organização</CardTitle>
            <CardDescription>
              Alterações aplicadas apenas ao tenant autenticado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canManage ? (
              <OrganizationForm organization={organization} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Visualização: {organization.name}. Apenas owner/admin editam.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  } catch (error) {
    return (
      <ErrorState
        message={
          error instanceof AppError
            ? error.message
            : "Falha ao carregar configurações."
        }
        retryHref="/settings"
      />
    );
  }
}
