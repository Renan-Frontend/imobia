import "server-only";

const WINDOW_MS = 24 * 60 * 60 * 1000;

export type CustomerCareWindow = {
  open: boolean;
  lastInboundAt: Date | null;
  expiresAt: Date | null;
  reason?: string;
};

/**
 * Janela de 24h da Cloud API: respostas free-form só após mensagem do usuário.
 */
export function evaluateCustomerCareWindow(
  lastInboundAt: Date | string | null | undefined,
  now: Date = new Date(),
): CustomerCareWindow {
  if (!lastInboundAt) {
    return {
      open: false,
      lastInboundAt: null,
      expiresAt: null,
      reason: "Nenhuma mensagem inbound do cliente registrada.",
    };
  }

  const inbound =
    typeof lastInboundAt === "string" ? new Date(lastInboundAt) : lastInboundAt;

  if (Number.isNaN(inbound.getTime())) {
    return {
      open: false,
      lastInboundAt: null,
      expiresAt: null,
      reason: "Timestamp inbound inválido.",
    };
  }

  const expiresAt = new Date(inbound.getTime() + WINDOW_MS);
  const open = now.getTime() <= expiresAt.getTime();

  return {
    open,
    lastInboundAt: inbound,
    expiresAt,
    reason: open
      ? undefined
      : "Janela de 24 horas encerrada. Use template message aprovada pela Meta.",
  };
}
