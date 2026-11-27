import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSessionUser } from "@/server/auth";

export default async function HomePage() {
  if (isSupabaseConfigured()) {
    try {
      const user = await getSessionUser();
      if (user) redirect("/dashboard");
    } catch {
      // continua na landing
    }
  }

  return (
    <main className="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <p className="font-display text-5xl tracking-tight text-foreground md:text-6xl">
        ImobIA
      </p>
      <h1 className="mt-4 max-w-2xl text-2xl font-medium text-foreground/90 md:text-3xl">
        Atendimento imobiliário no WhatsApp, com IA e inbox para a equipe.
      </h1>
      <p className="mt-4 max-w-xl text-base text-muted-foreground">
        Cada imobiliária opera no próprio tenant: leads, imóveis, conversas e
        configurações isolados por organização.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/login">Entrar no painel</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/dashboard">Abrir dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
