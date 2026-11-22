// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

/**
 * Shared navigation model for the desktop header, bottom navigation, "Mehr" sheet and
 * command palette (DESIGN.md §4). Visibility mirrors the previous header:
 * finance and cashbook only with access, templates/admin only by role.
 */
export type NavRole = "admin" | "template_manager" | "user";

export type NavKey =
  | "home"
  | "tasks"
  | "boards"
  | "meetings"
  | "finance"
  | "cashbook"
  | "inventory"
  | "archive"
  | "templates"
  | "admin";

export type NavItem = { key: NavKey; href: string; label: string };
export type NavGroup = { label: string | null; items: NavItem[] };

export type NavContext = {
  role: NavRole;
  hasFinance: boolean;
  hasCashbook: boolean;
  /** Archiv-Freigabe (oder Admin): Reiter „Archiv“ sichtbar. */
  hasArchive?: boolean;
};

export function navGroups({ role, hasFinance, hasCashbook, hasArchive = false }: NavContext): NavGroup[] {
  const groups: NavGroup[] = [
    {
      label: null,
      items: [
        { key: "home", href: "/intern", label: "Startseite" },
        { key: "tasks", href: "/intern/aufgaben", label: "Aufgaben" },
      ],
    },
    {
      label: "Arbeit",
      items: [
        { key: "boards", href: "/intern/boards", label: "Boards" },
        { key: "meetings", href: "/intern/sitzungen", label: "Sitzungen" },
      ],
    },
    {
      label: "Finanzen",
      items: [
        ...(hasFinance ? [{ key: "finance" as const, href: "/finanzen", label: "Finanzen" }] : []),
        ...(hasCashbook ? [{ key: "cashbook" as const, href: "/intern/kassenbuch", label: "Kassenbuch" }] : []),
      ],
    },
    {
      label: "Ressourcen",
      items: [
        { key: "inventory", href: "/intern/inventar", label: "Inventar" },
        ...(hasArchive ? [{ key: "archive" as const, href: "/archiv", label: "Archiv" }] : []),
      ],
    },
    {
      label: "Verwaltung",
      items: [
        ...(role === "admin" || role === "template_manager"
          ? [{ key: "templates" as const, href: "/vorlagen", label: "Vorlagen" }]
          : []),
        ...(role === "admin" ? [{ key: "admin" as const, href: "/admin", label: "Admin Panel" }] : []),
      ],
    },
  ];
  return groups.filter((group) => group.items.length > 0);
}

/**
 * Flat order of the desktop header, as in the header before the redesign
 * (Startseite · Aufgaben · Boards · Kassenbuch · Sitzungen · Finanzen ·
 * Inventar · Vorlagen · Admin Panel).
 */
export function topNavItems({ role, hasFinance, hasCashbook, hasArchive = false }: NavContext): NavItem[] {
  return [
    { key: "home", href: "/intern", label: "Startseite" },
    { key: "tasks", href: "/intern/aufgaben", label: "Aufgaben" },
    { key: "boards", href: "/intern/boards", label: "Boards" },
    ...(hasCashbook ? [{ key: "cashbook" as const, href: "/intern/kassenbuch", label: "Kassenbuch" }] : []),
    { key: "meetings", href: "/intern/sitzungen", label: "Sitzungen" },
    ...(hasFinance ? [{ key: "finance" as const, href: "/finanzen", label: "Finanzen" }] : []),
    { key: "inventory", href: "/intern/inventar", label: "Inventar" },
    ...(hasArchive ? [{ key: "archive" as const, href: "/archiv", label: "Archiv" }] : []),
    ...(role === "admin" || role === "template_manager" ? [{ key: "templates" as const, href: "/vorlagen", label: "Vorlagen" }] : []),
    ...(role === "admin" ? [{ key: "admin" as const, href: "/admin", label: "Admin Panel" }] : []),
  ];
}

/** Active-state rules (previously spread over BottomNav.TABS.match). */
export function isNavActive(key: NavKey, pathname: string): boolean {
  switch (key) {
    case "home":
      return pathname === "/intern";
    case "tasks":
      return pathname.startsWith("/intern/aufgaben");
    case "boards":
      return pathname.startsWith("/intern/board") || pathname.startsWith("/intern/card");
    case "meetings":
      return pathname.startsWith("/intern/sitzungen");
    case "finance":
      return pathname.startsWith("/finanzen");
    case "cashbook":
      return pathname.startsWith("/intern/kassenbuch");
    case "inventory":
      return pathname.startsWith("/intern/inventar");
    case "archive":
      return pathname.startsWith("/archiv");
    case "templates":
      return pathname.startsWith("/vorlagen");
    case "admin":
      return pathname.startsWith("/admin");
  }
}

export type PaletteEntry = {
  id: string;
  label: string;
  hint: string;
  href: string;
  group: string;
};
