// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

import { clsx } from "clsx";

/** Segmented control styles (DESIGN.md §6.2) for existing toggle buttons. */
export const segmentedGroupClass = "scrollbar-none inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-neutral-100 p-1";

export function segmentClass(active: boolean) {
  return clsx(
    "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-[color,background-color,box-shadow] duration-fast focus-visible:shadow-focus focus-visible:outline-none",
    active ? "bg-surface text-primary shadow-xs" : "text-secondary hover:text-primary",
  );
}
