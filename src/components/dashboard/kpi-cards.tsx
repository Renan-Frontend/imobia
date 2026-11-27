import {
  BarChart3,
  Building2,
  CalendarDays,
  MessageCircle,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatPercentDelta } from "@/lib/utils";

type Delta = { current: number; previous: number };

export function KpiCards({
  totalLeads,
  activeConversations,
  conversionRate,
  appointmentsUpcoming,
  leadsDelta,
  conversationsDelta,
  appointmentsDelta,
}: {
  totalLeads: number;
  activeConversations: number;
  conversionRate: number;
  appointmentsUpcoming: number;
  leadsDelta: Delta;
  conversationsDelta: Delta;
  appointmentsDelta: Delta;
}) {
  const cards = [
    {
      label: "Leads ativos",
      value: String(totalLeads),
      icon: Users,
      delta: formatPercentDelta(leadsDelta.current, leadsDelta.previous),
    },
    {
      label: "Conversas ativas",
      value: String(activeConversations),
      icon: MessageCircle,
      delta: formatPercentDelta(
        conversationsDelta.current,
        conversationsDelta.previous,
      ),
    },
    {
      label: "Taxa de conversão",
      value: `${conversionRate}%`,
      icon: BarChart3,
      delta: { label: "ganhos / total", tone: "neutral" as const },
    },
    {
      label: "Visitas agendadas",
      value: String(appointmentsUpcoming),
      icon: CalendarDays,
      delta: formatPercentDelta(
        appointmentsDelta.current,
        appointmentsDelta.previous,
      ),
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card
            key={card.label}
            className="overflow-hidden border-border/70 shadow-sm transition-shadow hover:shadow-md"
          >
            <CardContent className="flex items-start justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="mt-2 font-display text-3xl tracking-tight tabular-nums">
                  {card.value}
                </p>
                <p
                  className={cn(
                    "mt-2 text-xs font-medium",
                    card.delta.tone === "up" && "text-emerald-600",
                    card.delta.tone === "down" && "text-rose-600",
                    card.delta.tone === "neutral" && "text-muted-foreground",
                  )}
                >
                  {card.delta.label}
                  {card.delta.tone !== "neutral" ? (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      vs. semana anterior
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <Icon className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function PropertiesAvailableHint({ count }: { count: number }) {
  return (
    <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
      <Building2 className="h-3.5 w-3.5" />
      {count} imóveis disponíveis no catálogo desta imobiliária
    </p>
  );
}
