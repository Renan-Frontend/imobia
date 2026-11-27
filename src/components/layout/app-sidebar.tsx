"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function AppSidebar({
  organizationName,
}: {
  organizationName: string;
}) {
  const [open, setOpen] = useState(false);

  const brand = (
    <div className="border-b border-sidebar-border px-5 py-5">
      <p className="font-display text-xl tracking-tight text-sidebar-accent-foreground">
        ImobIA
      </p>
      <p className="mt-1 truncate text-xs text-sidebar-foreground/70">
        {organizationName}
      </p>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
        {brand}
        <SidebarNav />
      </aside>

      <div className="flex items-center gap-2 border-b border-border bg-background px-4 py-3 lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Abrir menu">
              <Menu className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            {brand}
            <SidebarNav onNavigate={() => setOpen(false)} />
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
