// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { ChevronsUpDown, LogOut, PanelLeftClose, PanelLeftOpen, Plug, UserRound } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/ui/Icon";
import { logoutAction } from "@/lib/auth/actions";
import { NavIcon } from "./NavIcon";
import { isNavActive, navGroups, type NavContext } from "./nav-items";

type Pref = "auto" | "expanded" | "collapsed";
const STORAGE_KEY = "gremio:sidebar";

const ROLE_LABEL: Record<NavContext["role"], string> = {
  admin: "Administration",
  template_manager: "Vorlagen-Verwaltung",
  user: "Mitglied",
};

/**
 * Desktop navigation (md+), DESIGN.md §4.1. "auto" keeps the rail collapsed
 * between md and xl and expanded from xl; an explicit choice is remembered
 * locally. Every link keeps its visible label as accessible name so that the
 * collapsed rail stays usable with assistive technology.
 */
export function Sidebar({
  context,
  boards,
  displayName,
  avatarSrc,
}: {
  context: NavContext;
  boards: { id: number; name: string }[];
  displayName: string;
  avatarSrc: string | null;
}) {
  const pathname = usePathname() ?? "";
  const [pref, setPref] = useState<Pref>("auto");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "expanded" || stored === "collapsed") setPref(stored);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function toggle(currentlyExpanded: boolean) {
    const next: Pref = currentlyExpanded ? "collapsed" : "expanded";
    setPref(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  // Visibility helpers: in "auto" the breakpoint decides via CSS.
  const label = pref === "expanded" ? "inline" : pref === "collapsed" ? "hidden" : "hidden xl:inline";
  const block = pref === "expanded" ? "block" : pref === "collapsed" ? "hidden" : "hidden xl:block";
  const flexIfExpanded = pref === "expanded" ? "flex" : pref === "collapsed" ? "hidden" : "hidden xl:flex";

  return (
    <aside
      aria-label="Hauptnavigation"
      className={clsx(
        "sticky top-0 z-sidebar hidden h-screen shrink-0 flex-col border-r border-subtle bg-sidebar transition-[width] duration-slow ease-out md:flex",
        pref === "expanded" ? "w-[248px]" : pref === "collapsed" ? "w-16" : "w-16 xl:w-[248px]",
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
        <Link href="/intern" className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:shadow-focus focus-visible:outline-none" aria-label="Gremio Startseite">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-7 w-7 shrink-0 object-contain" />
          <span className={clsx("truncate text-base font-semibold tracking-tight text-primary", label)}>Gremio</span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {navGroups(context).map((group, index) => (
          <div key={group.label ?? "root"} className={index === 0 ? "mt-1" : "mt-6"}>
            {group.label && (
              <div className={clsx("mb-1 px-2.5 text-xs font-medium text-muted", block)}>{group.label}</div>
            )}
            {group.label && index > 0 && (
              <div className={clsx("mx-2.5 mb-2 h-px bg-neutral-150", pref === "expanded" ? "hidden" : pref === "collapsed" ? "block" : "block xl:hidden")} aria-hidden />
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isNavActive(item.key, pathname);
                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      aria-label={item.label}
                      title={item.label}
                      aria-current={active ? "page" : undefined}
                      className={clsx(
                        "group flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors duration-fast focus-visible:shadow-focus focus-visible:outline-none",
                        active
                          ? "bg-surface font-semibold text-primary shadow-sm"
                          : "font-medium text-secondary hover:bg-neutral-150/70 hover:text-primary",
                      )}
                    >
                      <NavIcon navKey={item.key} className={active ? "text-brand-600" : "text-muted group-hover:text-primary"} />
                      <span className={clsx("truncate", label)}>{item.label}</span>
                    </Link>
                    {item.key === "boards" && boards.length > 0 && (
                      <ul className={clsx("mb-1 mt-0.5 space-y-0.5", block)} aria-label="Deine Boards">
                        {boards.map((board) => {
                          const boardActive = pathname === `/intern/board/${board.id}` || pathname.startsWith(`/intern/board/${board.id}/`);
                          return (
                            <li key={board.id}>
                              <Link
                                href={`/intern/board/${board.id}`}
                                aria-current={boardActive ? "page" : undefined}
                                aria-label={board.name}
                                className={clsx(
                                  "flex h-8 items-center gap-2.5 rounded-lg pl-[2.15rem] pr-2.5 text-small transition-colors duration-fast focus-visible:shadow-focus focus-visible:outline-none",
                                  boardActive ? "font-medium text-primary" : "text-secondary hover:bg-neutral-150/70 hover:text-primary",
                                )}
                              >
                                <span className={clsx("h-1.5 w-1.5 shrink-0 rounded-full", boardActive ? "bg-brand-600" : "bg-neutral-300")} aria-hidden />
                                {/* Name als generierter Inhalt: Boardnamen bleiben im Seitentext eindeutig. */}
                                <span aria-hidden="true" data-label={board.name} className="truncate before:content-[attr(data-label)]" />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-1 border-t border-subtle p-3">
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Konto: ${displayName}`}
            title={displayName}
            className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors duration-fast hover:bg-neutral-150/70 focus-visible:shadow-focus focus-visible:outline-none"
          >
            <Avatar username={displayName} src={avatarSrc} size={28} />
            <span className={clsx("min-w-0 flex-1", block)}>
              <span className="block truncate text-small font-medium text-primary">{displayName}</span>
              <span className="block truncate text-xs text-muted">{ROLE_LABEL[context.role]}</span>
            </span>
            <Icon icon={ChevronsUpDown} size={14} className={clsx("text-muted", block)} />
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute bottom-full left-0 z-popover mb-2 w-56 rounded-xl border border-subtle bg-surface p-1 shadow-lg"
            >
              <Link role="menuitem" href="/intern/konto" className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm text-primary hover:bg-neutral-100">
                <Icon icon={UserRound} className="text-muted" />
                Mein Konto
              </Link>
              <Link role="menuitem" href="/intern/konto/verbindungen" className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm text-primary hover:bg-neutral-100">
                <Icon icon={Plug} className="text-muted" />
                Verbindungen
              </Link>
              <div className="my-1 h-px bg-neutral-150" />
              <form action={logoutAction}>
                <button role="menuitem" type="submit" className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm text-danger-700 hover:bg-danger-50">
                  <Icon icon={LogOut} />
                  Abmelden
                </button>
              </form>
            </div>
          )}
        </div>
        <ToggleButton pref={pref} onToggle={toggle} flexIfExpanded={flexIfExpanded} />
      </div>
    </aside>
  );
}

function ToggleButton({ pref, onToggle, flexIfExpanded }: { pref: Pref; onToggle: (expanded: boolean) => void; flexIfExpanded: string }) {
  const cls = "flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-small text-muted transition-colors duration-fast hover:bg-neutral-150/70 hover:text-primary focus-visible:shadow-focus focus-visible:outline-none";
  if (pref === "auto") {
    // Two buttons, the breakpoint shows the matching one.
    return (
      <>
        <button type="button" onClick={() => onToggle(false)} className={clsx(cls, "xl:hidden")} aria-label="Navigation ausklappen" title="Navigation ausklappen">
          <Icon icon={PanelLeftOpen} />
        </button>
        <button type="button" onClick={() => onToggle(true)} className={clsx(cls, "hidden xl:flex")} aria-label="Navigation einklappen">
          <Icon icon={PanelLeftClose} />
          <span>Einklappen</span>
        </button>
      </>
    );
  }
  const expanded = pref === "expanded";
  return (
    <button
      type="button"
      onClick={() => onToggle(expanded)}
      className={cls}
      aria-label={expanded ? "Navigation einklappen" : "Navigation ausklappen"}
      title={expanded ? undefined : "Navigation ausklappen"}
    >
      <Icon icon={expanded ? PanelLeftClose : PanelLeftOpen} />
      <span className={flexIfExpanded}>Einklappen</span>
    </button>
  );
}
