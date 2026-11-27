"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function AppSidebar({
  organizationName,
  userEmail,
  role,
}: {
  organizationName: string;
  userEmail?: string | null;
  role?: string;
}) {
  const [open, setOpen] = useState(false);
  const initials = (userEmail || organizationName || "IA")
    .split(/[@\s.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const brand = (
    <div className="border-b border-sidebar-border/80 px-5 py-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 text-sm font-bold text-emerald-200">
          IA
        </div>
        <div className="min-w-0">
          <p className="font-display text-xl leading-none tracking-tight text-white">
            ImobIA
          </p>
          <p className="mt-1 truncate text-xs text-sidebar-foreground/60">
            {organizationName}
          </p>
        </div>
      </div>
    </div>
  );

  const profile = (
    <div className="mt-auto border-t border-sidebar-border/80 p-4">
      <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-3">
        <Avatar className="h-9 w-9">
          <AvatarFallback>{initials || "U"}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">
            {userEmail || "Usuário"}
          </p>
          <p className="truncate text-xs capitalize text-sidebar-foreground/55">
            {role || "membro"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[260px] shrink-0 bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
        {brand}
        <SidebarNav />
        {profile}
      </aside>

      <div className="flex items-center gap-2 border-b border-border bg-card/80 px-4 py-3 backdrop-blur lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Abrir menu">
              <Menu className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent className="flex flex-col bg-sidebar p-0 text-sidebar-foreground">
            {brand}
            <SidebarNav onNavigate={() => setOpen(false)} />
            {profile}
          </SheetContent>
        </Sheet>
        <div>
          <p className="font-display text-lg leading-none">ImobIA</p>
          <p className="text-xs text-muted-foreground">{organizationName}</p>
        </div>
      </div>
    </>
  );
}
