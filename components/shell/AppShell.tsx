// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

import Link from "next/link";
import type { ReactNode } from "react";
import type { User } from "@/lib/db/schema";
import { accessibleCashbooks } from "@/lib/cashbook/access";
import { getAccessibleFinanceBoards } from "@/lib/finance";
import { getAccessibleBoards } from "@/lib/authz";
import { getAccessibleInventoryBoards } from "@/lib/inventory";
import { accessibleAreas } from "@/lib/meetings/access";
import { sortByUserBoardOrder } from "@/lib/board-order";
import { Avatar } from "@/components/Avatar";
import { BottomNav } from "@/components/BottomNav";
import { CommandPalette } from "./CommandPalette";
import { Sidebar } from "./Sidebar";
import { navGroups, type NavContext, type PaletteEntry } from "./nav-items";

function avatarUrl(user: User): string | null {
  return user.avatarPath ? `/api/avatar/${user.id}` : null;
}

/**
 * Internal application frame (DESIGN.md §4.1/§4.2): sidebar from md, sticky
 * topbar with quick navigation, compact mobile header and the bottom tab bar.
 * Loads only navigation data the user can already access.
 */
export async function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const [cashbooks, financeBoards, boards, inventories, areas] = await Promise.all([
    accessibleCashbooks(user),
    getAccessibleFinanceBoards(user),
    getAccessibleBoards(user).then((list) => sortByUserBoardOrder(user.id, list)),
    getAccessibleInventoryBoards(user),
    accessibleAreas(user),
  ]);
  const context: NavContext = {
    role: user.role,
    hasCashbook: cashbooks.length > 0,
    hasFinance: financeBoards.length > 0,
  };
  const displayName = user.name?.trim() || user.username;

  const palette: PaletteEntry[] = [
    ...navGroups(context).flatMap((group) =>
      group.items.map((item) => ({ id: `nav-${item.key}`, label: item.label, hint: group.label ?? "", href: item.href, group: "Bereiche" })),
    ),
    { id: "nav-account", label: "Mein Konto", hint: "Profil, Signatur, Tokens", href: "/intern/konto", group: "Bereiche" },
    { id: "action-board", label: "Neues Board erstellen", hint: "Aktion", href: "/intern/board/neu", group: "Aktionen" },
    { id: "action-inventory", label: "Neues Inventar erstellen", hint: "Aktion", href: "/intern/inventar/neu", group: "Aktionen" },
    ...boards.map((board) => ({ id: `board-${board.id}`, label: board.name, hint: board.inventoryBoardId != null ? "Leihvorgänge" : "Board", href: `/intern/board/${board.id}`, group: "Boards" })),
    ...areas.map((area) => ({ id: `area-${area.id}`, label: area.name, hint: "Sitzungsbereich", href: `/intern/sitzungen/bereich/${area.id}`, group: "Sitzungen" })),
    ...financeBoards.map((board) => ({ id: `finance-${board.id}`, label: board.name, hint: "Finanzübersicht", href: `/finanzen/${board.id}`, group: "Finanzen" })),
    ...cashbooks.map((book) => ({ id: `cashbook-${book.id}`, label: book.name, hint: "Kassenbuch", href: `/intern/kassenbuch/${book.id}`, group: "Finanzen" })),
    ...inventories.map((inventory) => ({ id: `inventory-${inventory.id}`, label: inventory.name, hint: "Inventar", href: `/intern/inventar/${inventory.id}`, group: "Inventar" })),
  ];

  return (
    <div className="min-h-screen md:flex">
      <a
        href="#main"
        className="sr-only z-toast rounded-lg bg-surface px-4 py-2 text-sm font-medium text-primary shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Zum Inhalt springen
      </a>
      <Sidebar
        context={context}
        boards={boards.slice(0, 5).map((board) => ({ id: board.id, name: board.name }))}
        displayName={displayName}
        avatarSrc={avatarUrl(user)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-topbar flex h-14 items-center justify-between border-b border-subtle bg-surface px-4 md:hidden">
          <Link href="/intern" className="flex items-center gap-2 text-base font-semibold tracking-tight text-primary">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Gremio Logo" className="h-7 w-auto" />
            <span>Gremio</span>
          </Link>
          <Link href="/intern/konto" aria-label="Konto" className="rounded-full focus-visible:shadow-focus focus-visible:outline-none">
            <Avatar username={displayName} src={avatarUrl(user)} size={32} />
          </Link>
        </header>
        <div className="sticky top-0 z-topbar hidden h-14 items-center justify-end gap-3 border-b border-subtle bg-app/90 px-6 backdrop-blur-sm md:flex xl:px-8">
          <CommandPalette entries={palette} />
        </div>
        <main id="main" className="w-full flex-1 px-4 pb-28 pt-6 md:px-6 md:pb-12 xl:px-8">
          {children}
        </main>
      </div>
      <BottomNav
        hasCashbook={context.hasCashbook}
        hasFinance={context.hasFinance}
        role={user.role}
        displayName={displayName}
        avatarSrc={avatarUrl(user)}
      />
    </div>
  );
}
