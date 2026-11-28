"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Revalida Server Components periodicamente (lista/thread da Inbox).
 * Pausa quando a aba está oculta.
 */
export function AutoRefresh({
  intervalMs = 5000,
  enabled = true,
}: {
  intervalMs?: number;
  enabled?: boolean;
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

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, intervalMs, router]);

  return null;
}
