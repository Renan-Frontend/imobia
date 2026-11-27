import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Card, CardContent } from "@/components/ui/card";
import { PropertyForm } from "@/components/properties/property-form";
import { AppError, requireOrgContext } from "@/server/auth";
import { createProperty } from "@/server/actions/properties";

export default async function NewPropertyPage() {
  try {
    const { role } = await requireOrgContext();
    if (role !== "owner" && role !== "admin") {
      redirect("/properties");
    }

    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Novo imóvel"
          description="Cadastro vinculado automaticamente à organização autenticada."
        />
        <Card>
          <CardContent className="p-6">
            <PropertyForm action={createProperty} />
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
            : "Não foi possível abrir o formulário."
        }
        retryHref="/properties/new"
      />
    );
  }
}
