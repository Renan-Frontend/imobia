import Link from "next/link";
import { cn } from "@/lib/utils";

export function SidebarPlanCard({
  planName = "Profissional",
  guest = false,
  className,
}: {
  planName?: string;
  guest?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-3 mb-4 rounded-2xl border border-white/10 bg-white/5 p-3.5",
        className,
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-sidebar-foreground/45">
        Plano {planName}
      </p>
      <p className="mt-1 text-sm font-semibold text-white">
        {guest ? "Experimente grátis" : "Assinatura ativa"}
      </p>
      <Link
        href={guest ? "/dashboard" : "/settings"}
        className="mt-3 flex h-9 w-full items-center justify-center rounded-full bg-[#50E3A4] text-xs font-bold text-[#002216] transition hover:bg-[#6eebc0]"
      >
        {guest ? "Ver planos" : "Gerenciar plano"}
      </Link>
    </div>
  );
}
