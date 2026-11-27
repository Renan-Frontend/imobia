import "server-only";

export const OPENAI_FALLBACK_REPLY =
  "Estou com uma instabilidade temporária no atendimento automático. Pode tentar de novo em instantes ou pedir para falar com um corretor.";

export function isOpenAIFailure(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as {
    status?: number;
    code?: string;
    name?: string;
    message?: string;
  };
  if (e.name === "APIError" || e.name === "OpenAIError") return true;
  if (typeof e.status === "number" && e.status >= 400) return true;
  if (
    typeof e.message === "string" &&
    /openai|rate limit|timeout|overloaded/i.test(e.message)
  ) {
    return true;
  }
  return false;
}

export function describeOpenAIFailure(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "openai_unknown_error";
}
