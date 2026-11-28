import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function ReportsPage() {
  return (
    <EmptyState
      title="Relatórios"
      description="Em breve: relatórios de conversão, origem de leads e performance da equipe — no mesmo painel ImobIA."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard">Voltar ao dashboard</Link>
        </Button>
      }
    />
  );
}
