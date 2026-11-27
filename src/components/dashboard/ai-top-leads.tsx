import { Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

export function AiTopLeads({
  leads,
}: {
  leads: Array<{
    id: string;
    name: string;
    nextAction: string;
    probability: number;
    score: number;
  }>;
}) {
  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          Leads prioritários
        </CardTitle>
        <CardDescription>
          Priorização com base em status, orçamento e dados já capturados — sem
          inventar imóveis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {leads.length === 0 ? (
          <EmptyState
            title="Nenhum lead ativo"
            description="Quando houver leads nesta organização, a priorização aparece aqui."
          />
        ) : (
          <ul className="space-y-3">
            {leads.map((lead) => (
              <li
                key={lead.id}
                className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card px-3 py-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {lead.name
                    .split(" ")
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{lead.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {lead.nextAction}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">
                    {lead.probability}%
                  </p>
                  <span
                    className={cn(
                      "mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
                      lead.score >= 75
                        ? "bg-emerald-100 text-emerald-800"
                        : lead.score >= 55
                          ? "bg-amber-100 text-amber-900"
                          : "bg-slate-100 text-slate-700",
                    )}
                  >
                    {lead.score}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
