// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

import { clsx } from "clsx";

function initials(username: string): string {
  const parts = username
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
}

// Deterministische Farbe aus dem Benutzernamen.
// Soft initials palette (DESIGN.md §6.13): light tint with dark text.
const PALETTE = [
  ["#d9e8ff", "#1e3a8a"],
  ["#d1fae5", "#065f46"],
  ["#fef3c7", "#92400e"],
  ["#ede9fe", "#5b21b6"],
  ["#fee2e2", "#991b1b"],
  ["#cffafe", "#155e75"],
  ["#fce7f3", "#9d174d"],
  ["#e3e7ed", "#232b37"],
] as const;

function colorFor(username: string): readonly [string, string] {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export function Avatar({
  username,
  src,
  size = 32,
  className,
}: {
  username: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={username}
        width={size}
        height={size}
        className={clsx("shrink-0 rounded-full object-cover", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={clsx(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold",
        className,
      )}
      style={{
        width: size,
        height: size,
        backgroundColor: colorFor(username)[0],
        color: colorFor(username)[1],
        fontSize: size * 0.38,
      }}
      title={username}
    >
      {initials(username)}
    </span>
  );
}
