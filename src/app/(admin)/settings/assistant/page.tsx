import { redirect } from "next/navigation";
import { UsePaywallButton } from "@/components/auth/use-paywall-button";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { AssistantForm } from "@/components/settings/assistant-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isNextControlFlowError } from "@/lib/next-errors";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getDemoAiSettings } from "@/server/demo-data";
import { getAiSettings } from "@/server/queries";

export default async function AssistantSettingsPage() {
  try {
    const access = await getPanelAccess();
    const { organizationId, role, canUse, isDemoAdmin, showExamples } = access;
    if (role !== "owner" && role !== "admin") {
      redirect("/settings");
    }

    const settings = showExamples
      ? getDemoAiSettings()
      : access.isDemoAdmin
        ? {
            ...getDemoAiSettings(),
            system_prompt: "",
            handoff_keywords: ["falar com humano", "corretor"],
          }
        : await getAiSettings(organizationId);

    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader
          title="Assistente IA"
          description={
            showExamples
              ? "Exemplo de prompt — entre para configurar o seu."
              : "Ajuste prompt e handoff. Espaço pronto para a sua operação."
          }
        />
        <Card>
          <CardHeader>
            <CardTitle>Configuração</CardTitle>
          </CardHeader>
          <CardContent>
            {canUse && !isDemoAdmin ? (
              <AssistantForm settings={settings} />
            ) : (
              <div className="space-y-3 text-sm">
                {settings ? (
                  <>
                    <p>
                      <span className="text-muted-foreground">Modelo: </span>
                      {settings.model}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Temperatura: </span>
                      {settings.temperature}
                    </p>
                    <div>
                      <p className="text-muted-foreground">Prompt</p>
                      <p className="mt-1 whitespace-pre-wrap rounded-md bg-muted/50 p-3">
                        {settings.system_prompt}
                      </p>
                    </div>
                  </>
                ) : null}
                {!canUse ? (
                  <UsePaywallButton
                    canUse={false}
                    nextPath="/settings/assistant"
                  >
                    Editar assistente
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
            : "Falha ao carregar o assistente."
        }
        retryHref="/settings/assistant"
      />
    );
  }
}
