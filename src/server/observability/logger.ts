import "server-only";

export type LogLevel = "debug" | "info" | "warn" | "error" | "critical";

export type LogFields = {
  organizationId?: string | null;
  conversationId?: string | null;
  action?: string;
  [key: string]: unknown;
};

function sanitize(fields: LogFields): LogFields {
  const blocked = [
    "access_token",
    "accessToken",
    "access_token_encrypted",
    "authorization",
    "apiKey",
    "api_key",
    "OPENAI_API_KEY",
    "WHATSAPP_APP_SECRET",
    "SUPABASE_SERVICE_ROLE_KEY",
  ];

  const out: LogFields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (blocked.some((b) => key.toLowerCase().includes(b.toLowerCase()))) {
      out[key] = "[redacted]";
      continue;
    }
    if (typeof value === "string" && value.length > 500) {
      out[key] = `${value.slice(0, 500)}…`;
      continue;
    }
    out[key] = value;
  }
  return out;
}

export function logStructured(
  level: LogLevel,
  message: string,
  fields: LogFields = {},
) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    message,
    ...sanitize(fields),
  };

  const line = JSON.stringify(payload);
  if (level === "error" || level === "critical") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}
