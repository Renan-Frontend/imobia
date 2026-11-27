import { Bell, Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signOut } from "@/server/actions/auth";

export function AdminTopbar({
  email,
  role,
  humanConversations = 0,
}: {
  email?: string | null;
  role?: string;
  humanConversations?: number;
}) {
  const initials = (email || "IA")
    .split(/[@\s.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <header className="sticky top-0 z-20 hidden border-b border-border/70 bg-background/80 px-6 py-4 backdrop-blur-md lg:block">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <form action="/properties" method="get" className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              placeholder="Buscar imóveis, bairros, cidades..."
              className="h-11 rounded-full border-border/80 bg-card pl-10 shadow-sm"
            />
          </form>
        </div>

        <div className="relative">
          <Button
            asChild
            variant="outline"
            size="icon"
            className="h-11 w-11 rounded-full"
          >
            <a href="/inbox?status=human" aria-label="Conversas humanas">
              <Bell className="h-4 w-4" />
            </a>
          </Button>
          {humanConversations > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
              {humanConversations > 9 ? "9+" : humanConversations}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3 rounded-full border border-border/80 bg-card py-1.5 pl-1.5 pr-3 shadow-sm">
          <Avatar className="h-9 w-9">
            <AvatarFallback>{initials || "U"}</AvatarFallback>
          </Avatar>
          <div className="hidden xl:block">
            <p className="max-w-[160px] truncate text-sm font-medium leading-none">
              {email}
            </p>
            <p className="mt-1 text-[11px] capitalize text-muted-foreground">
              {role}
            </p>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm" className="h-8 px-2">
              Sair
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
