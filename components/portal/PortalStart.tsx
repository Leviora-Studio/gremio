// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio
import Link from "next/link";
import { FilePlus2, FolderOpen } from "lucide-react";
import { Icon } from "@/components/ui/Icon";

/** Einstieg des Antragsportals: neuer Antrag oder Entwurf fortsetzen. */
export function PortalStart({ available }: { available: boolean }) {
  if (!available) return <div className="card px-6 py-10 text-center text-sm text-muted">Aktuell ist keine Antragstellung möglich.</div>;
  const tile = "card flex flex-col gap-3 p-6 transition hover:border-brand-300 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500";
  return <div className="grid gap-4 sm:grid-cols-2">
    <Link href="/antrag/neu" className={tile}><Icon icon={FilePlus2} className="h-6 w-6 text-brand-600" /><span className="text-lg font-semibold text-primary">Neuen Antrag stellen</span><span className="text-sm text-secondary">Schritt für Schritt: Ausweis, Angaben, Kosten. Am Ende prüfst du das fertige PDF und reichst verbindlich ein.</span></Link>
    <Link href="/antrag/fortsetzen" className={tile}><Icon icon={FolderOpen} className="h-6 w-6 text-brand-600" /><span className="text-lg font-semibold text-primary">Antragsentwurf fortsetzen</span><span className="text-sm text-secondary">Mit deinem Entwurfslink machst du dort weiter, wo du aufgehört hast. Entwürfe bleiben 30 Tage nach der letzten Änderung gespeichert.</span></Link>
  </div>;
}
