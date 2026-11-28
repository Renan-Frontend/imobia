import { ErrorState } from "@/components/shared/error-state";
import { PropertiesWorkspace } from "@/components/properties/properties-workspace";
import { isNextControlFlowError } from "@/lib/next-errors";
import { AppError } from "@/server/auth";
import { getPanelAccess } from "@/server/auth-gate";
import { getDemoProperties } from "@/server/demo-data";
import { listProperties } from "@/server/queries";

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
    id?: string;
    new?: string;
  }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";
  const q = params.q ?? "";

  try {
    const access = await getPanelAccess();
    const properties = access.showExamples
      ? getDemoProperties({ status, q })
      : access.isDemoAdmin
        ? []
        : await listProperties(access.organizationId, { status, q });
    const canManage = access.role === "owner" || access.role === "admin";

    return (
      <PropertiesWorkspace
        properties={properties}
        canManage={canManage}
        canUse={access.canUse}
        showExamples={access.showExamples}
        status={status}
        q={q}
        initialOpenId={params.id ?? null}
        initialNew={params.new === "1"}
      />
    );
  } catch (error) {
    if (isNextControlFlowError(error)) throw error;
    return (
      <ErrorState
        message={
          error instanceof AppError
            ? error.message
            : "Falha ao carregar imóveis."
        }
        retryHref="/properties"
      />
    );
  }
}
