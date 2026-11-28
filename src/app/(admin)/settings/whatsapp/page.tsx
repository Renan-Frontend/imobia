import { redirect } from "next/navigation";
import { UsePaywallButton } from "@/components/auth/use-paywall-button";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { WhatsappForm } from "@/components/settings/whatsapp-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isNextControlFlowError } from "@/lib/next-errors";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getDemoWhatsappChannels } from "@/server/demo-data";
import { getWhatsappChannels } from "@/server/queries";

export default async function WhatsappSettingsPage() {
  try {
    const access = await getPanelAccess();
    const { organizationId, role, canUse, isDemoAdmin, showExamples } = access;
    if (role !== "owner" && role !== "admin") {
      redirect("/settings");
    }

    const channels = showExamples
      ? getDemoWhatsappChannels()
      : access.isDemoAdmin
        ? []
        : await getWhatsappChannels(organizationId);
    const primary = channels[0] ?? null;

    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader
          title="WhatsApp"
          description={
            showExamples
              ? "Exemplo de canal — entre para conectar o seu."
              : "Conecte o Cloud API da Meta. Este espaço já está pronto para o cadastro."
          }
        />
        <Card>
          <CardHeader>
            <CardTitle>Canal</CardTitle>
            <CardDescription>
              {channels.length
                ? `${channels.length} canal(is) neste tenant.`
                : "Nenhum canal ainda — cadastre o da Meta Cloud API."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canUse && !isDemoAdmin ? (
              <WhatsappForm channel={primary} />
            ) : (
              <div className="space-y-3 text-sm">
                {primary ? (
                  <>
                    <p>
                      <span className="text-muted-foreground">Display: </span>
                      {primary.display_phone}
                    </p>
                    <p>
                      <span className="text-muted-foreground">
                        Phone Number ID:{" "}
                      </span>
                      {primary.phone_number_id}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Ativo: </span>
                      {primary.is_active ? "sim" : "não"}
                    </p>
                  </>
                ) : (
                  <p className="text-muted-foreground">Nenhum canal cadastrado.</p>
                )}
                {!canUse ? (
                  <UsePaywallButton
                    canUse={false}
                    nextPath="/settings/whatsapp"
                  >
                    Configurar WhatsApp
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
            : "Falha ao carregar WhatsApp."
        }
        retryHref="/settings/whatsapp"
      />
    );
  }
}
