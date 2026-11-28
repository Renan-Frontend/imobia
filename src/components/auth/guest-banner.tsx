import Link from "next/link";
import { Button } from "@/components/ui/button";

export function GuestBanner() {
  return (
    <div className="border-b border-amber-200/80 bg-amber-50 px-4 py-3 text-amber-950 md:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed">
          Você está na <span className="font-semibold">demonstração</span>.
          Dashboard, imóveis e agenda usam dados de exemplo. Leads, inbox,
          equipe e configurações exigem conta.
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/signup">Criar conta</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
