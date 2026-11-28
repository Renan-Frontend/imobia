import { redirect } from "next/navigation";
import { getSessionAccess, requireOrgContext } from "@/server/auth";
import { DEMO_ORG } from "@/server/demo-data";
import type { MemberRole, Organization } from "@/types/database";

export type PanelAccess = {
  /** Pode executar ações (criar/editar/salvar). */
  canUse: boolean;
  isGuest: boolean;
  isDemoAdmin: boolean;
  /**
   * Sem conta: mostra exemplos para a pessoa entender o produto.
   * Com conta: false — lista real ou vazia, pronta para criar.
   */
  showExamples: boolean;
  organization: Organization;
  organizationId: string;
  role: MemberRole;
};

/**
 * Sem conta → exemplos (só ver).
 * Com conta → espaço preparado para criar (dados reais ou vazio).
 */
export async function getPanelAccess(): Promise<PanelAccess> {
  const access = await getSessionAccess();

  if (access.mode === "needs_onboarding") {
    redirect("/onboarding");
  }

  if (access.mode === "guest") {
    return {
      canUse: false,
      isGuest: true,
      isDemoAdmin: false,
      showExamples: true,
      organization: DEMO_ORG,
      organizationId: DEMO_ORG.id,
      role: "owner",
    };
  }

  if (access.mode === "demo_admin") {
    return {
      canUse: true,
      isGuest: false,
      isDemoAdmin: true,
      showExamples: false,
      organization: {
        ...DEMO_ORG,
        name: "Minha imobiliária",
        slug: "minha-imobiliaria",
      },
      organizationId: DEMO_ORG.id,
      role: "owner",
    };
  }

  const ctx = await requireOrgContext();
  return {
    canUse: true,
    isGuest: false,
    isDemoAdmin: false,
    showExamples: false,
    organization: ctx.organization,
    organizationId: ctx.organizationId,
    role: ctx.role,
  };
}
