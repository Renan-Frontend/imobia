"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import {
  bottomNavItems,
  moreNavItems,
} from "@/components/layout/nav-items";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

function isActivePath(pathname: string, href: string) {
  return (
    pathname === href ||
    (href !== "/dashboard" &&
      href !== "/settings" &&
      pathname.startsWith(`${href}/`))
  );
}

export function AdminBottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const moreActive = moreNavItems.some((item) =>
    isActivePath(pathname, item.href),
  );

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        aria-label="Navegação principal"
      >
        <ul className="mx-auto flex h-14 max-w-lg items-stretch justify-between px-0.5 pt-0.5">
          {bottomNavItems.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href} className="flex min-w-0 flex-1">
                <Link
                  href={item.href}
                  className={cn(
                    "flex w-full flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium transition-colors",
                    active
                      ? "text-emerald-700"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex h-9 w-[3.25rem] items-center justify-center rounded-full transition-colors",
                      active && "bg-emerald-500/15",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-5 w-5",
                        active && "text-emerald-700",
                      )}
                      strokeWidth={active ? 2.25 : 1.75}
                    />
                  </span>
                  <span className="truncate leading-none">{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li className="flex min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex w-full flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium transition-colors",
                moreActive
                  ? "text-emerald-700"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-label="Mais opções"
            >
              <span
                className={cn(
                  "inline-flex h-9 w-[3.25rem] items-center justify-center rounded-full transition-colors",
                  moreActive && "bg-emerald-500/15",
                )}
              >
                <MoreHorizontal
                  className="h-5 w-5"
                  strokeWidth={moreActive ? 2.25 : 1.75}
                />
              </span>
              <span className="leading-none">Mais</span>
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-2xl border-border bg-background p-0 pb-[env(safe-area-inset-bottom)] text-foreground"
        >
          <div className="border-b border-border/70 px-5 py-4">
            <p className="text-sm font-semibold text-foreground">Mais</p>
            <p className="text-xs text-muted-foreground">
              Agenda, equipe e configurações
            </p>
          </div>
          <ul className="flex flex-col gap-0.5 p-3">
            {moreNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-emerald-500/10 text-emerald-800"
                        : "text-foreground hover:bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-9 w-9 items-center justify-center rounded-lg",
                        active
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}
