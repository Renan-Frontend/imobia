"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Building2, Menu } from "lucide-react";
import { GuestLoginButton } from "@/components/auth/guest-login-button";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { signOut } from "@/server/actions/auth";

export function AppSidebar({
  userEmail,
  guest = false,
  humanConversations = 0,
}: {
  organizationName: string;
  userEmail?: string | null;
  role?: string;
  guest?: boolean;
  humanConversations?: number;
}) {
  const [open, setOpen] = useState(false);

  const rawName = guest
    ? "Visitante"
    : (userEmail?.split("@")[0] || userEmail || "Usuário");
  const profileName =
    rawName.charAt(0).toUpperCase() + rawName.slice(1).toLowerCase();

  const profile = (
    <div className="border-b border-sidebar-border/80 px-5 py-6">
      <div className="flex items-center gap-3.5">
        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-emerald-400/20 ring-1 ring-white/10">
          <img
            src="/avatars/perfil-teste.png"
            alt="Foto de perfil"
            width={40}
            height={40}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </div>
        <div className="flex min-w-0 flex-col items-start justify-center gap-1">
          <p className="truncate font-display text-xl leading-none tracking-tight text-white">
            {profileName}
          </p>
          {guest ? (
            <GuestLoginButton
              label="Crie sua conta"
              title="Criar conta"
              description="Crie sua conta ImobIA e comece a usar o painel na sua imobiliária."
              variant="link"
              size="none"
              className="justify-start pl-1 text-xs font-medium leading-none text-emerald-300 underline-offset-2 hover:bg-transparent hover:text-emerald-200 hover:underline"
            />
          ) : (
            <Link
              href="/settings"
              className="text-xs font-medium leading-none text-emerald-300 underline-offset-2 hover:text-emerald-200 hover:underline"
            >
              Acesse seu perfil
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  const signOutFooter = !guest ? (
    <div className="mt-auto border-t border-sidebar-border/80 p-4">
      <form action={signOut}>
        <Button
          type="submit"
          variant="ghost"
          className="w-full justify-start gap-2 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
        >
          <span aria-hidden>👋</span>
          Encerrar sessão
        </Button>
      </form>
    </div>
  ) : null;

  const menuSheet = (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Abrir menu"
          className={
            guest
              ? "h-10 w-10 shrink-0 text-white hover:bg-white/10 hover:text-white"
              : "h-10 w-10 shrink-0"
          }
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col bg-sidebar p-0 text-sidebar-foreground">
        {profile}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SidebarNav onNavigate={() => setOpen(false)} />
        </div>
        {signOutFooter}
      </SheetContent>
    </Sheet>
  );

  return (
    <>
      {/* Desktop sidebar — inalterado */}
      <aside className="sticky top-0 hidden h-svh w-[240px] shrink-0 bg-sidebar text-sidebar-foreground lg:flex lg:flex-col xl:w-[260px]">
        {profile}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SidebarNav />
        </div>
        {signOutFooter}
      </aside>

      {/* Mobile header (referência): menu | logo | sino + avatar */}
      <div
        className={
          guest
            ? "sticky top-0 z-30 flex items-center gap-2 bg-[#002216] px-3 py-2.5 text-white lg:hidden"
            : "sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/95 px-3 py-2.5 backdrop-blur lg:hidden"
        }
      >
        {menuSheet}

        <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
          <span
            className={
              guest
                ? "inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#50E3A4]/20 text-[#50E3A4]"
                : "inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700"
            }
          >
            <Building2 className="h-4 w-4" aria-hidden />
          </span>
          <span
            className={
              guest
                ? "text-[15px] font-semibold tracking-tight text-white"
                : "text-[15px] font-semibold tracking-tight text-foreground"
            }
          >
            ImobIA
          </span>
        </div>

        <div className="flex shrink-0 items-center">
          {guest ? (
            <GuestLoginButton
              label=""
              title="Entrar"
              description="Entre na sua conta ImobIA para continuar de onde parou."
              initialMode="login"
              variant="ghost"
              size="icon"
              aria-label="Notificações"
              className="relative h-10 w-10 text-white hover:bg-white/10 hover:text-white"
              endIcon={<Bell className="h-5 w-5" />}
            />
          ) : (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative h-10 w-10"
            >
              <Link href="/inbox?status=human" aria-label="Conversas humanas">
                <Bell className="h-5 w-5" />
                {humanConversations > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
                ) : null}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
