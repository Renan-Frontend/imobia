import { AdminTopbar } from "@/components/layout/admin-topbar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ErrorState } from "@/components/shared/error-state";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { AppError, requireOrgContext } from "@/server/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorState
          title="Supabase não configurado"
          message="Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no ambiente. A service_role key nunca deve ir para o client."
        />
      </div>
    );
  }

  try {
    const { organization, user, role, organizationId } =
      await requireOrgContext();

    const supabase = await createClient();
    const { count: humanConversations } = await supabase
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("status", "human");

    return (
      <div className="flex min-h-screen flex-col lg:flex-row">
        <AppSidebar
          organizationName={organization.name}
          userEmail={user.email}
          role={role}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar
            email={user.email}
            role={role}
            humanConversations={humanConversations ?? 0}
          />
          <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
        </div>
      </div>
    );
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "Erro inesperado ao carregar o painel.";
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorState message={message} retryHref="/login" />
      </div>
    );
  }
}
