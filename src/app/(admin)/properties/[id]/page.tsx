import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Card, CardContent } from "@/components/ui/card";
import { PropertyForm } from "@/components/properties/property-form";
import { AppError, requireOrgContext } from "@/server/auth";
import { updateProperty } from "@/server/actions/properties";
import { getProperty } from "@/server/queries";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const { organizationId, role } = await requireOrgContext();
    const property = await getProperty(organizationId, id);
    if (!property) notFound();

    const canManage = role === "owner" || role === "admin";
    if (!canManage) {
      redirect("/properties");
    }

    const boundUpdate = updateProperty.bind(null, id);

    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title={property.title}
          description="Edição restrita à organização dona do registro (RLS + filtro organization_id)."
        />
        <Card>
          <CardContent className="p-6">
            <PropertyForm property={property} action={boundUpdate} />
          </CardContent>
        </Card>
      </div>
    );
  } catch (error) {
    if ((error as { digest?: string })?.digest === "NEXT_NOT_FOUND") {
      throw error;
    }
    return (
      <ErrorState
        message={
          error instanceof AppError
            ? error.message
            : "Falha ao carregar o imóvel."
        }
        retryHref={`/properties/${id}`}
      />
    );
  }
}
