import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AdminTopbar({
  humanConversations = 0,
  guest = false,
}: {
  email?: string | null;
  role?: string;
  humanConversations?: number;
  guest?: boolean;
}) {
  return (
    <header
      className={
        guest
          ? "z-20 bg-background px-3 pb-1 pt-3 sm:px-4 md:border-b md:border-border/70 md:bg-background/90 md:px-6 md:py-4 md:backdrop-blur-md"
          : "sticky top-0 z-20 border-b border-border/70 bg-background/90 px-3 py-2.5 backdrop-blur-md sm:px-4 md:px-6 md:py-4"
      }
    >
      <div className="flex items-center gap-2 sm:gap-3 md:gap-4">
        <div className="min-w-0 flex-1">
          <form action="/properties" method="get" className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              placeholder="Buscar imóveis, bairros, cidades..."
              className="h-11 rounded-full border-border/80 bg-card pl-10 text-sm shadow-sm sm:h-11"
              aria-label="Buscar imóveis, bairros, cidades"
            />
          </form>
        </div>

        {guest ? (
          <div className="hidden shrink-0 rounded-full border border-border/80 bg-card px-3 py-2 text-xs text-muted-foreground shadow-sm md:block md:px-4 md:text-sm">
            Visitante · só visualização
          </div>
        ) : (
          /* Sino no desktop; no mobile fica no header do AppSidebar */
          <div className="relative hidden shrink-0 lg:block">
            <Button
              asChild
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-full sm:h-11 sm:w-11"
            >
              <Link href="/inbox?status=human" aria-label="Conversas humanas">
                <Bell className="h-4 w-4" />
              </Link>
            </Button>
            {humanConversations > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
                {humanConversations > 9 ? "9+" : humanConversations}
              </span>
            ) : null}
          </div>
        )}
      </div>
    </header>
  );
}
