"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { primaryNav, secondaryNav } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

function NavGroup({
  items,
  onNavigate,
}: {
  items: typeof primaryNav | typeof secondaryNav;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-1">
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/settings" &&
            item.href !== "/dashboard" &&
            pathname.startsWith(`${item.href}/`));
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
              active
                ? "bg-white/12 text-white shadow-sm ring-1 ring-white/10"
                : "text-sidebar-foreground/70 hover:bg-white/6 hover:text-white",
            )}
          >
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                active
                  ? "bg-emerald-400/20 text-emerald-200"
                  : "bg-white/5 text-sidebar-foreground/70 group-hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span className="flex-1">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      <NavGroup items={primaryNav} onNavigate={onNavigate} />
      <div>
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/40">
          Sistema
        </p>
        <NavGroup items={secondaryNav} onNavigate={onNavigate} />
      </div>
    </nav>
  );
}
