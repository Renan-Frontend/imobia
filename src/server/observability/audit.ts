import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { logStructured, type LogLevel } from "@/server/observability/logger";

export async function writeAuditLog(
  supabase: SupabaseClient,
  entry: {
    organizationId?: string | null;
    actorUserId?: string | null;
    action: string;
    resourceType?: string;
    resourceId?: string;
    severity?: LogLevel;
    metadata?: Record<string, unknown>;
  },
) {
  const severity = entry.severity ?? "info";
  logStructured(severity, entry.action, {
    organizationId: entry.organizationId,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId,
    ...(entry.metadata ?? {}),
  });

  const { error } = await supabase.from("audit_logs").insert({
    organization_id: entry.organizationId ?? null,
    actor_user_id: entry.actorUserId ?? null,
    action: entry.action,
    resource_type: entry.resourceType ?? null,
    resource_id: entry.resourceId ?? null,
    severity,
    metadata: entry.metadata ?? {},
  });

  if (error) {
    logStructured("warn", "audit_log_insert_failed", {
      action: entry.action,
      error: error.message,
    });
  }
}
