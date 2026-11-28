import Link from "next/link";
import { UsePaywallButton } from "@/components/auth/use-paywall-button";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { OrganizationForm } from "@/components/settings/organization-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { isNextControlFlowError } from "@/lib/next-errors";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";

export default async function SettingsPage() {
  try {
    const access = await getPanelAccess();
    const { organization, role, canUse, isDemoAdmin, showExamples } = access;
    const canManage = role === "owner" || role === "admin";

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title="Configurações"
          description={
            showExamples
              ? "Exemplo de configuração — entre para preparar a sua imobiliária."
              : "Espaço pronto: organize dados, WhatsApp e assistente da sua conta."
          }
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
              {canUse && !isDemoAdmin
                ? "Alterações aplicadas apenas ao tenant autenticado."
                : "Visualização liberada. Editar pede conta."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canManage && canUse && !isDemoAdmin ? (
              <OrganizationForm organization={organization} />
            ) : (
              <div className="space-y-3 text-sm">
                <p>
                  <span className="text-muted-foreground">Nome: </span>
                  {organization.name}
                </p>
                <p>
                  <span className="text-muted-foreground">Slug: </span>
                  {organization.slug}
                </p>
                <p>
                  <span className="text-muted-foreground">Timezone: </span>
                  {organization.timezone}
                </p>
                {!canUse ? (
                  <UsePaywallButton canUse={false} nextPath="/settings">
                    Editar organização
                  </UsePaywallButton>
                ) : null}
              </div>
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
            : "Falha ao carregar configurações."
        }
        retryHref="/settings"
      />
    );
  }
}
