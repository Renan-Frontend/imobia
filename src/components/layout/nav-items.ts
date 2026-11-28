import {
  Building2,
  CalendarDays,
  Inbox,
  LayoutDashboard,
  MessageSquareText,
  Settings,
  Users,
  Bot,
  Smartphone,
} from "lucide-react";

export const primaryNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: MessageSquareText },
  { href: "/properties", label: "Imóveis", icon: Building2 },
  { href: "/inbox", label: "Conversas", icon: Inbox },
  { href: "/appointments", label: "Agenda", icon: CalendarDays },
] as const;

export const secondaryNav = [
  { href: "/team", label: "Equipe", icon: Users },
  { href: "/settings", label: "Configurações", icon: Settings },
  { href: "/settings/whatsapp", label: "WhatsApp", icon: Smartphone },
  { href: "/settings/assistant", label: "Assistente IA", icon: Bot },
] as const;

/** Ordem da bottom nav (referência mobile). */
export const bottomNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/properties", label: "Imóveis", icon: Building2 },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/inbox", label: "Conversas", icon: Inbox },
] as const;

export const moreNavItems = [
  { href: "/appointments", label: "Agenda", icon: CalendarDays },
  ...secondaryNav,
] as const;
