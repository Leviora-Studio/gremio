// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { ChevronDown, LogOut, Plug, UserRound } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/ui/Icon";
import { logoutAction } from "@/lib/auth/actions";
import { isNavActive, topNavItems, type NavContext } from "./nav-items";

/**
 * Desktop header (md+), DESIGN.md §4.1: logo, all areas side by side as in the
 * header before the redesign, quick search and the account menu. Below md the
 * compact mobile header and the bottom tab bar take over.
 */
export function TopBar({
  context,
  displayName,
  avatarSrc,
  search,
}: {
  context: NavContext;
  displayName: string;
  avatarSrc: string | null;
  search: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  return (
    <header className="sticky top-0 z-topbar hidden border-b border-subtle bg-surface md:block">
      <div className="flex h-14 items-center gap-5 px-6 xl:px-8">
        <Link
          href="/intern"
          className="flex shrink-0 items-center gap-2 rounded-lg text-base font-semibold text-primary focus-visible:shadow-focus focus-visible:outline-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Gremio Logo" className="h-7 w-auto" />
          <span>Gremio</span>
        </Link>
        <nav aria-label="Hauptnavigation" className="scrollbar-none flex min-w-0 flex-1 self-stretch overflow-x-auto">
          <ul className="flex items-stretch gap-1">
            {topNavItems(context).map((item) => {
              const active = isNavActive(item.key, pathname);
              return (
                <li key={item.key} className="flex">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "relative flex items-center whitespace-nowrap rounded-md px-2.5 text-sm font-medium transition-colors duration-fast focus-visible:shadow-focus focus-visible:outline-none",
                      "after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full",
                      active ? "text-brand-700 after:bg-brand-600" : "text-neutral-700 hover:text-primary after:bg-transparent",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          {search}
          <AccountMenu displayName={displayName} avatarSrc={avatarSrc} />
        </div>
      </div>
    </header>
  );
}

function AccountMenu({ displayName, avatarSrc }: { displayName: string; avatarSrc: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Konto: ${displayName}`}
        className="flex h-9 items-center gap-2 rounded-lg pl-1 pr-1.5 text-sm font-medium text-secondary transition-colors duration-fast hover:bg-neutral-100 hover:text-primary focus-visible:shadow-focus focus-visible:outline-none"
      >
        <Avatar username={displayName} src={avatarSrc} size={28} />
        <span className="hidden max-w-40 truncate text-neutral-700 lg:inline">{displayName}</span>
        <Icon icon={ChevronDown} size={14} className="text-muted" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-popover mt-2 w-56 rounded-xl border border-subtle bg-surface p-1 shadow-lg">
          <div className="truncate px-2.5 pb-1.5 pt-1 text-xs text-muted">{displayName}</div>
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
  );
}
