import { Badge } from "@/components/ui/badge";

const leadLabels: Record<string, string> = {
  new: "Novo",
  qualifying: "Qualificando",
  qualified: "Qualificado",
  appointment: "Visita",
  won: "Ganho",
  lost: "Perdido",
};

const propertyLabels: Record<string, string> = {
  draft: "Rascunho",
  available: "Disponível",
  reserved: "Reservado",
  sold: "Vendido",
  inactive: "Inativo",
};

const conversationLabels: Record<string, string> = {
  bot: "IA",
  human: "Humano",
  closed: "Fechada",
};

const appointmentLabels: Record<string, string> = {
  scheduled: "Agendada",
  completed: "Concluída",
  cancelled: "Cancelada",
  no_show: "Não compareceu",
};

export function LeadStatusBadge({ status }: { status: string }) {
  const variant =
    status === "won"
      ? "success"
      : status === "lost"
        ? "muted"
        : status === "qualified" || status === "appointment"
          ? "warning"
          : "secondary";
  return <Badge variant={variant}>{leadLabels[status] ?? status}</Badge>;
}

export function PropertyStatusBadge({ status }: { status: string }) {
  const variant =
    status === "available"
      ? "success"
      : status === "sold"
        ? "muted"
        : status === "reserved"
          ? "warning"
          : "secondary";
  return <Badge variant={variant}>{propertyLabels[status] ?? status}</Badge>;
}

export function ConversationStatusBadge({ status }: { status: string }) {
  const variant =
    status === "human" ? "warning" : status === "bot" ? "secondary" : "muted";
  return (
    <Badge variant={variant}>{conversationLabels[status] ?? status}</Badge>
  );
}

export function AppointmentStatusBadge({ status }: { status: string }) {
  const variant =
    status === "completed"
      ? "success"
      : status === "cancelled" || status === "no_show"
        ? "muted"
        : "warning";
  return (
    <Badge variant={variant}>{appointmentLabels[status] ?? status}</Badge>
  );
}
