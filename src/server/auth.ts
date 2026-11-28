import { redirect } from "next/navigation";
import { DEMO_ADMIN_USER } from "@/lib/auth/demo-admin";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { hasDemoAdminSession } from "@/server/demo-admin";
import { DEMO_ORG } from "@/server/demo-data";
import type { MembershipWithOrg, MemberRole, Organization } from "@/types/database";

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
  if (await hasDemoAdminSession()) {
    return {
      id: DEMO_ADMIN_USER.id,
      email: DEMO_ADMIN_USER.email,
    } as NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
  }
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

function demoOrgContext() {
  const membership: MembershipWithOrg = {
    id: "demo-member-1",
    organization_id: DEMO_ORG.id,
    user_id: DEMO_ADMIN_USER.id,
    role: "owner",
    created_at: DEMO_ORG.created_at,
    updated_at: DEMO_ORG.updated_at,
    organizations: DEMO_ORG,
  };

  return {
    user: {
      id: DEMO_ADMIN_USER.id,
      email: DEMO_ADMIN_USER.email,
    } as NonNullable<Awaited<ReturnType<typeof getSessionUser>>>,
    membership,
    organization: DEMO_ORG as Organization,
    organizationId: DEMO_ORG.id,
    role: "owner" as MemberRole,
    isDemoAdmin: true as const,
  };
}

export async function requireOrgContext() {
  if (await hasDemoAdminSession()) {
    return demoOrgContext();
  }

  const user = await requireUser();
  const membership = await getActiveMembership(user.id);

  if (!membership?.organizations) {
    redirect("/onboarding");
  }

  return {
    user,
    membership,
    organization: membership.organizations,
    organizationId: membership.organization_id,
    role: membership.role as MemberRole,
    isDemoAdmin: false as const,
  };
}

export type SessionAccess =
  | { mode: "guest" }
  | {
      mode: "needs_onboarding";
      user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
    }
  | {
      mode: "demo_admin";
      user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
      organization: Organization;
      organizationId: string;
      role: MemberRole;
    }
  | {
      mode: "authenticated";
      user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
      membership: MembershipWithOrg;
      organization: NonNullable<MembershipWithOrg["organizations"]>;
      organizationId: string;
      role: MemberRole;
    };

/** Sessão opcional: visitante, admin demo, onboarding ou usuário real. */
export async function getSessionAccess(): Promise<SessionAccess> {
  if (await hasDemoAdminSession()) {
    const ctx = demoOrgContext();
    return {
      mode: "demo_admin",
      user: ctx.user,
      organization: ctx.organization,
      organizationId: ctx.organizationId,
      role: ctx.role,
    };
  }

  if (!isSupabaseConfigured()) {
    return { mode: "guest" };
  }

  const user = await getSessionUser();
  if (!user) {
    return { mode: "guest" };
  }

  const membership = await getActiveMembership(user.id);
  if (!membership?.organizations) {
    return { mode: "needs_onboarding", user };
  }

  return {
    mode: "authenticated",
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
