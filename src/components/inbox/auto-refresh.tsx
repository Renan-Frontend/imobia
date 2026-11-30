"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Atualiza a Inbox: Realtime (quase imediato) + poll de fallback.
 * Pausa quando a aba está oculta.
 */
export function AutoRefresh({
  intervalMs = 8000,
  enabled = true,
  organizationId,
}: {
  intervalMs?: number;
  enabled?: boolean;
  /** Com org: escuta inserts/updates em messages e conversations. */
  organizationId?: string;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;

    const tick = () => {
      if (document.visibilityState === "hidden") return;
      router.refresh();
    };

    const id = window.setInterval(tick, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    let supabase: ReturnType<typeof createClient> | null = null;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null =
      null;

    if (organizationId) {
      try {
        supabase = createClient();
        channel = supabase
          .channel(`inbox-live:${organizationId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "messages",
              filter: `organization_id=eq.${organizationId}`,
            },
            () => tick(),
          )
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "conversations",
              filter: `organization_id=eq.${organizationId}`,
            },
            () => tick(),
          )
          .subscribe();
      } catch {
        // Sem Realtime, fica só o poll.
      }
    }

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      if (supabase && channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [enabled, intervalMs, organizationId, router]);

  return null;
}
