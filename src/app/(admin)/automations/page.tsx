import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function AutomationsPage() {
  return (
    <EmptyState
      title="Automações"
      description="Em breve: fluxos automáticos de follow-up e handoff. Enquanto isso, configure o assistente de IA."
      action={
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/settings/assistant">Assistente IA</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Voltar ao dashboard</Link>
          </Button>
        </div>
      }
    />
  );
}
