import { AppSidebar } from "@/components/layout/app-sidebar";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AppError, requireOrgContext } from "@/server/auth";
import { signOut } from "@/server/actions/auth";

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
    const { organization, user, role } = await requireOrgContext();

    return (
      <div className="flex min-h-screen flex-col lg:flex-row">
        <AppSidebar organizationName={organization.name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="hidden items-center justify-end gap-3 border-b border-border/70 bg-background/70 px-6 py-3 backdrop-blur lg:flex">
            <div className="text-right text-sm">
              <p className="font-medium text-foreground">{user.email}</p>
              <p className="text-xs capitalize text-muted-foreground">{role}</p>
            </div>
            <form action={signOut}>
              <Button type="submit" variant="outline" size="sm">
                Sair
              </Button>
            </form>
          </header>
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
