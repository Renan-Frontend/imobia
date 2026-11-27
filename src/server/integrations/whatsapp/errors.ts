import "server-only";

export class WhatsappSendError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly retryable: boolean = true,
  ) {
    super(message);
    this.name = "WhatsappSendError";
  }
}

export function isMetaFailure(error: unknown): boolean {
  return (
    error instanceof WhatsappSendError ||
    (error instanceof Error && /whatsapp|graph\.facebook|meta/i.test(error.message))
  );
}
