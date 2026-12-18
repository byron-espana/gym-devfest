import { CreditCard, LayoutDashboard, ListChecks, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

/** Menú principal. "Socios" se adapta al nombre que el negocio usa para sus clientes. */
export function navigation(memberLabel: string): NavItem[] {
  return [
    { title: "Inicio", href: "/panel", icon: LayoutDashboard },
    { title: plural(capitalize(memberLabel)), href: "/panel/members", icon: Users },
    { title: "Planes", href: "/panel/plans", icon: ListChecks },
    { title: "Suscripciones", href: "/panel/subscriptions", icon: CreditCard },
  ];
}

export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function plural(word: string) {
  return /[aeiou]$/i.test(word) ? `${word}s` : `${word}es`;
}
