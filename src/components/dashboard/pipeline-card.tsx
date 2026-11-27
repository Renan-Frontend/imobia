import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrencyBRL } from "@/lib/utils";

const SEGMENTS = [
  { key: "new", label: "Novos", color: "hsl(var(--chart-new))" },
  {
    key: "qualifying",
    label: "Qualificando",
    color: "hsl(var(--chart-qualifying))",
  },
  {
    key: "qualified",
    label: "Qualificados",
    color: "hsl(var(--chart-qualified))",
  },
  {
    key: "appointment",
    label: "Visita",
    color: "hsl(var(--chart-appointment))",
  },
] as const;

export function PipelineCard({
  pipeline,
  pipelineValueCents,
  avgBudgetCents,
  highestBudgetCents,
  leadCount,
}: {
  pipeline: Record<(typeof SEGMENTS)[number]["key"], number>;
  pipelineValueCents: number;
  avgBudgetCents: number | null;
  highestBudgetCents: number | null;
  leadCount: number;
}) {
  const total =
    pipeline.new +
    pipeline.qualifying +
    pipeline.qualified +
    pipeline.appointment;

  let offset = 0;
  const arcs = SEGMENTS.map((segment) => {
    const value = pipeline[segment.key];
    const pct = total > 0 ? value / total : 0;
    const length = pct * 100;
    const dasharray = `${length} ${100 - length}`;
    const dashoffset = 100 - offset;
    offset += length;
    return { ...segment, value, dasharray, dashoffset };
  });

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle>Valor do pipeline</CardTitle>
        <CardDescription>
          Orçamentos máximos dos leads ativos desta organização
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid items-center gap-6 md:grid-cols-[180px_1fr]">
          <div className="relative mx-auto h-44 w-44">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15.915"
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth="3.2"
              />
              {total === 0 ? null : (
                arcs.map((arc) =>
                  arc.value === 0 ? null : (
                    <circle
                      key={arc.key}
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="none"
                      stroke={arc.color}
                      strokeWidth="3.2"
                      strokeDasharray={arc.dasharray}
                      strokeDashoffset={arc.dashoffset}
                      strokeLinecap="round"
                    />
                  ),
                )
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="font-display text-lg leading-tight tracking-tight">
                {formatCurrencyBRL(pipelineValueCents || null)}
              </p>
              <p className="text-xs text-muted-foreground">
                {leadCount} lead{leadCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              {SEGMENTS.map((segment) => (
                <div
                  key={segment.key}
                  className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-sm"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: segment.color }}
                    />
                    {segment.label}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {pipeline[segment.key]}
                  </span>
                </div>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/70 p-3">
                <p className="text-xs text-muted-foreground">Orçamento médio</p>
                <p className="mt-1 text-sm font-semibold">
                  {formatCurrencyBRL(avgBudgetCents)}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 p-3">
                <p className="text-xs text-muted-foreground">Maior orçamento</p>
                <p className="mt-1 text-sm font-semibold">
                  {formatCurrencyBRL(highestBudgetCents)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
