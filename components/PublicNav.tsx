// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

import Link from "next/link";
import { FileSignature, MessageSquareText, Package, type LucideIcon } from "lucide-react";
import { Icon } from "./ui/Icon";

/**
 * Navigation zwischen den öffentlichen Bereichen (Antrag · Feedback · Inventar),
 * DESIGN.md §4.4: schlanke Kopfzeile mit Logo und Segment-Navigation. Der
 * aktuelle Bereich wird über `current` markiert und nicht verlinkt. Die
 * öffentlichen Seiten haben bewusst keinen Login-Link.
 */
const AREAS: readonly { key: "antrag" | "feedback" | "inventar"; href: string; label: string; icon: LucideIcon }[] = [
  { key: "antrag", href: "/", label: "Antrag stellen", icon: FileSignature },
  { key: "feedback", href: "/feedback", label: "Feedback geben", icon: MessageSquareText },
  { key: "inventar", href: "/inventar", label: "Inventar & Ausleihe", icon: Package },
] as const;

export type PublicArea = (typeof AREAS)[number]["key"];

export function PublicNav({ current }: { current: PublicArea }) {
  return (
    <header className="mb-10 flex flex-col gap-4 border-b border-subtle pb-5 sm:flex-row sm:items-center sm:justify-between">
      <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight text-primary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
        Gremio
      </Link>
      <nav aria-label="Öffentliche Bereiche" className="scrollbar-none -mx-1 overflow-x-auto px-1">
        <div className="inline-flex gap-0.5 rounded-lg bg-neutral-100 p-1">
          {AREAS.map((a) =>
            a.key === current ? (
              <span
                key={a.key}
                aria-current="page"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-surface px-3 text-sm font-semibold text-primary shadow-xs"
              >
                <Icon icon={a.icon} className="text-brand-600" />
                {a.label}
              </span>
            ) : (
              <Link
                key={a.key}
                href={a.href}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium text-secondary transition-colors duration-fast hover:text-primary"
              >
                <Icon icon={a.icon} className="text-muted" />
                {a.label}
              </Link>
            ),
          )}
        </div>
      </nav>
    </header>
  );
}
