// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listSealCertificates } from "@/lib/seal";
import { getReceiptBranding } from "@/lib/receipt-branding";
import { CompromiseSealForm, GenerateSealForm, UploadSealForm } from "@/components/admin/SealForms";

const date = (value: Date) => value.toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" });

/** Siegelzertifikat der Instanz (Antragsportal, docs/ANTRAGSPORTAL_PLAN.md Phase 3). */
export default async function SealPage() {
  await requireAdmin();
  const certificates = await listSealCertificates();
  const active = certificates.find((row) => !row.retiredAt && row.notAfter.getTime() > Date.now());
  const branding = await getReceiptBranding();
  return <div className="mx-auto max-w-3xl space-y-6">
    <div><h2 className="text-xl font-semibold">Antragssiegel</h2><p className="mt-1 text-sm text-slate-500">Gremio siegelt jedes über das Antragsportal eingereichte Antrags-PDF. Jede spätere Änderung am PDF macht das Siegel ungültig. Fingerabdrücke stehen öffentlich unter <Link className="text-link" href="/antragssiegel">Antragssiegel</Link>.</p></div>
    {!active && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Es ist kein gültiges Siegelzertifikat aktiv. Anträge werden angenommen, aber nicht gesiegelt; ein nachträgliches Siegeln ist nicht möglich.</p>}
    {active && <section className="card space-y-1 p-5"><h3 className="font-semibold">Aktives Zertifikat</h3><p className="text-sm">{active.subject}</p><p className="text-sm text-slate-500">Gültig {date(active.notBefore)} bis {date(active.notAfter)} · {active.source === "generated" ? "von Gremio erzeugt" : "hochgeladen"}</p><p className="break-all font-mono text-xs">SHA-256 {active.fingerprintSha256}</p></section>}
    <section className="card space-y-3 p-5"><h3 className="font-semibold">Zertifikat erzeugen</h3><GenerateSealForm organization={branding.organization === "Gremio" ? "" : branding.organization} hasActive={!!active} /></section>
    <section className="card space-y-3 p-5"><h3 className="font-semibold">Zertifikat hochladen</h3><UploadSealForm /></section>
    {certificates.length > 0 && <section className="card space-y-4 p-5"><h3 className="font-semibold">Alle Zertifikate</h3>{certificates.map((row) => <div key={row.id} className="border-t border-subtle pt-3 first:border-0 first:pt-0"><p className="text-sm font-medium">{row.subject}{row.compromisedAt ? <span className="ml-2 text-red-700">kompromittiert seit {date(row.compromisedAt)}</span> : row.retiredAt ? <span className="ml-2 text-slate-500">stillgelegt seit {date(row.retiredAt)}</span> : <span className="ml-2 text-green-700">aktiv</span>}</p><p className="text-xs text-slate-500">Aktiviert {date(row.activatedAt)} · gültig bis {date(row.notAfter)}</p><p className="break-all font-mono text-xs">{row.fingerprintSha256}</p>{!row.compromisedAt && <CompromiseSealForm id={row.id} />}</div>)}</section>}
  </div>;
}
