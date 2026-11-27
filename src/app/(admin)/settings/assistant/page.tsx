import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { AssistantForm } from "@/components/settings/assistant-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppError, requireOrgContext } from "@/server/auth";
import { getAiSettings } from "@/server/queries";

export default async function AssistantSettingsPage() {
  try {
    const { organizationId, role } = await requireOrgContext();
    if (role !== "owner" && role !== "admin") {
      redirect("/settings");
    }

    const settings = await getAiSettings(organizationId);

    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader
          title="Assistente IA"
          description="Prompt e regras de handoff usados apenas no contexto desta imobiliária."
        />
        <Card>
          <CardHeader>
            <CardTitle>Configuração</CardTitle>
          </CardHeader>
          <CardContent>
            <AssistantForm settings={settings} />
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
            : "Falha ao carregar o assistente."
        }
        retryHref="/settings/assistant"
      />
    );
  }
}
