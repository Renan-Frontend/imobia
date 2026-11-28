import { redirect } from "next/navigation";
import { ViewOnlyBanner } from "@/components/auth/view-only-banner";
import { AdminBottomNav } from "@/components/layout/admin-bottom-nav";
import { AdminTopbar } from "@/components/layout/admin-topbar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ErrorState } from "@/components/shared/error-state";
import { isNextControlFlowError } from "@/lib/next-errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { AppError, getSessionAccess } from "@/server/auth";
import { DEMO_ORG } from "@/server/demo-data";

export const dynamic = "force-dynamic";

function AdminChrome({
  guest = false,
  sidebar,
  banner,
  topbar,
  children,
}: {
  guest?: boolean;
  sidebar: React.ReactNode;
  banner?: React.ReactNode;
  topbar: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-h-screen flex-col overflow-x-clip lg:flex-row",
        guest ? "bg-[#002216]" : "bg-background",
      )}
    >
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        {banner}
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col bg-background pb-[calc(4.25rem+env(safe-area-inset-bottom))] lg:pb-0",
            guest &&
              "rounded-t-[1.5rem] shadow-[0_-8px_30px_rgba(0,0,0,0.18)] lg:rounded-none lg:shadow-none",
          )}
        >
          {topbar}
          <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-4 sm:px-4 sm:py-6 md:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
      <AdminBottomNav />
    </div>
  );
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    const access = await getSessionAccess();

    if (access.mode === "needs_onboarding") {
      redirect("/onboarding");
    }

    if (access.mode === "guest") {
      return (
        <AdminChrome
          guest
          sidebar={
            <AppSidebar
              organizationName={DEMO_ORG.name}
              userEmail="Visitante"
              role="ver grátis"
              guest
            />
          }
          banner={<ViewOnlyBanner />}
          topbar={<AdminTopbar guest />}
        >
          {children}
        </AdminChrome>
      );
    }

    if (access.mode === "demo_admin") {
      return (
        <AdminChrome
          sidebar={
            <AppSidebar
              organizationName={access.organization.name}
              userEmail={access.user.email}
              role={access.role}
              humanConversations={2}
            />
          }
          topbar={
            <AdminTopbar
              email={access.user.email}
              role={access.role}
              humanConversations={2}
            />
          }
        >
          {children}
        </AdminChrome>
      );
    }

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

    const supabase = await createClient();
    const { count: humanConversations } = await supabase
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", access.organizationId)
      .eq("status", "human");

    return (
      <AdminChrome
        sidebar={
          <AppSidebar
            organizationName={access.organization.name}
            userEmail={access.user.email}
            role={access.role}
            humanConversations={humanConversations ?? 0}
          />
        }
        topbar={
          <AdminTopbar
            email={access.user.email}
            role={access.role}
            humanConversations={humanConversations ?? 0}
          />
        }
      >
        {children}
      </AdminChrome>
    );
  } catch (error) {
    if (isNextControlFlowError(error)) throw error;
    const message =
      error instanceof AppError
        ? error.message
        : "Erro inesperado ao carregar o painel.";
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <ErrorState message={message} retryHref="/dashboard" />
      </div>
    );
  }
}
