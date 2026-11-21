// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { clsx } from "clsx";
import { Icon } from "./Icon";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "locked";

const BADGE_TONES: Record<Tone, string> = {
  neutral: "bg-neutral-50 text-neutral-700 ring-neutral-200",
  brand: "bg-brand-50 text-brand-800 ring-brand-200",
  success: "bg-success-50 text-success-800 ring-success-200",
  warning: "bg-warning-50 text-warning-800 ring-warning-200",
  danger: "bg-danger-50 text-danger-800 ring-danger-200",
  locked: "bg-locked-50 text-locked-800 ring-locked-200",
};

const DOT_TONES: Record<Tone, string> = {
  neutral: "bg-neutral-400",
  brand: "bg-brand-600",
  success: "bg-success-600",
  warning: "bg-warning-600",
  danger: "bg-danger-600",
  locked: "bg-locked-600",
};

/** State badge (DESIGN.md §6.5): soft fill, inset ring, optional icon. */
export function Badge({
  tone = "neutral",
  icon,
  children,
  className,
  title,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={clsx(
        "inline-flex h-6 max-w-full items-center gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium ring-1 ring-inset",
        BADGE_TONES[tone],
        className,
      )}
    >
      {icon && <Icon icon={icon} size={14} />}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Status pill with dot, e.g. column state or meeting state. */
export function StatusPill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex h-6 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium",
        tone === "neutral" ? "bg-neutral-100 text-secondary" : BADGE_TONES[tone].replace(/ring-\S+/g, ""),
        className,
      )}
    >
      <span className={clsx("h-1.5 w-1.5 shrink-0 rounded-full", DOT_TONES[tone])} aria-hidden />
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Small numeric counter pill. */
export function CountPill({ children, tone = "neutral", className, label }: { children: ReactNode; tone?: "neutral" | "danger" | "brand"; className?: string; label?: string }) {
  return (
    <span
      aria-label={label}
      className={clsx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-2xs font-semibold tabular-nums",
        tone === "danger" ? "bg-danger-100 text-danger-800" : tone === "brand" ? "bg-brand-100 text-brand-800" : "bg-neutral-150 text-secondary",
        className,
      )}
    >
      {children}
    </span>
  );
}
