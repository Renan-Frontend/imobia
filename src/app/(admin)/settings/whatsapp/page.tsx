import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { WhatsappForm } from "@/components/settings/whatsapp-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppError, requireOrgContext } from "@/server/auth";
import { getWhatsappChannels } from "@/server/queries";

export default async function WhatsappSettingsPage() {
  try {
    const { organizationId, role } = await requireOrgContext();
    if (role !== "owner" && role !== "admin") {
      redirect("/settings");
    }

    const channels = await getWhatsappChannels(organizationId);
    const primary = channels[0] ?? null;

    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader
          title="WhatsApp"
          description="Credenciais do canal Cloud API desta organização. Token nunca é listado de volta."
        />
        <Card>
          <CardHeader>
            <CardTitle>Canal</CardTitle>
            <CardDescription>
              {channels.length
                ? `${channels.length} canal(is) cadastrado(s) neste tenant.`
                : "Nenhum canal ainda — cadastre o da Meta Cloud API."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WhatsappForm channel={primary} />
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
            : "Falha ao carregar WhatsApp."
        }
        retryHref="/settings/whatsapp"
      />
    );
  }
}
