import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { formatRelativePt } from "@/lib/utils";

const LABELS: Record<string, string> = {
  whatsapp_inbound: "Mensagem WhatsApp recebida",
  whatsapp_outbound: "Resposta enviada no WhatsApp",
  ai_completion: "Atendimento por IA concluído",
  handoff: "Conversa transferida para humano",
  ai_token: "Uso de tokens da IA",
};

export function RecentActivity({
  events,
}: {
  events: Array<{
    id: string;
    eventType: string;
    occurredAt: string;
  }>;
}) {
  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle>Atividade recente</CardTitle>
        <CardDescription>Eventos reais de uso desta organização</CardDescription>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState
            title="Sem atividade"
            description="Webhook, IA e envios WhatsApp geram o feed automaticamente."
          />
        ) : (
          <ul className="space-y-4">
            {events.map((event, index) => (
              <li key={event.id} className="flex gap-3">
                <div className="mt-1 flex flex-col items-center">
                  <span
                    className={
                      index % 2 === 0
                        ? "h-2.5 w-2.5 rounded-full bg-sky-500"
                        : "h-2.5 w-2.5 rounded-full bg-emerald-500"
                    }
                  />
                  {index < events.length - 1 ? (
                    <span className="mt-1 w-px flex-1 bg-border" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 pb-2">
                  <p className="text-sm font-medium">
                    {LABELS[event.eventType] ?? event.eventType}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatRelativePt(event.occurredAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
