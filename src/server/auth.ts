import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { MembershipWithOrg, MemberRole } from "@/types/database";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "NOT_CONFIGURED"
      | "UNAUTHENTICATED"
      | "NO_ORGANIZATION"
      | "FORBIDDEN"
      | "QUERY_FAILED",
  ) {
    super(message);
    this.name = "AppError";
  }
}

export async function requireConfiguredSupabase() {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY para usar o painel.",
      "NOT_CONFIGURED",
    );
  }
}

export async function getSessionUser() {
  await requireConfiguredSupabase();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function getActiveMembership(
  userId: string,
): Promise<MembershipWithOrg | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("*, organizations(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new AppError(
      `Falha ao carregar organização: ${error.message}`,
      "QUERY_FAILED",
    );
  }

  return data as MembershipWithOrg | null;
}

export async function requireOrgContext() {
  const user = await requireUser();
  const membership = await getActiveMembership(user.id);

  if (!membership?.organizations) {
    throw new AppError(
      "Você ainda não pertence a nenhuma imobiliária. Peça um convite ao administrador.",
      "NO_ORGANIZATION",
    );
  }

  return {
    user,
    membership,
    organization: membership.organizations,
    organizationId: membership.organization_id,
    role: membership.role as MemberRole,
  };
}

export function assertCanManageSettings(role: MemberRole) {
  if (role !== "owner" && role !== "admin") {
    throw new AppError(
      "Apenas owner ou admin podem alterar estas configurações.",
      "FORBIDDEN",
    );
  }
}
