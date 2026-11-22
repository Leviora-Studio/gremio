// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Lock, LockKeyhole } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { lockCardAction } from "@/app/intern/card/[id]/lock-actions";
export function CardLockControls({ cardId, statusId, locked, pending, canEdit }: {
    cardId: number;
    statusId: number;
    locked: boolean;
    pending: boolean;
    canEdit: boolean;
}) {
    const [open, setOpen] = useState(false), [error, setError] = useState("");
    const router = useRouter();
    if (locked)
        return <section className="flex gap-2.5 rounded-lg border border-locked-200 bg-locked-50 px-4 py-3 text-small text-locked-800"><Icon icon={Lock} className="mt-0.5 text-locked-600" /><p><strong className="font-semibold">Dauerhaft gesperrt:</strong> Karteninhalte und bestehende Dateien sind eingefroren. Spaltenwechsel und neue Quittungen bleiben möglich.</p></section>;
    if (!pending)
        return null;
    return <section className="card space-y-3 border-danger-200 bg-danger-50 p-4"><p className="flex items-center gap-2 font-semibold text-red-800"><Icon icon={LockKeyhole} className="text-danger-600" />Sperrbestätigung ausstehend</p><p className="text-sm text-danger-800">Der öffentliche Status bleibt bis zur Bestätigung unverändert. Die Sperre ist endgültig und kann nicht aufgehoben werden.</p>{canEdit && <button className="btn-primary w-full" onClick={() => setOpen(true)}><Icon icon={Lock} />Karte endgültig sperren</button>}{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<ConfirmDialog open={open} title="Karte endgültig sperren" message="Alle Karteninhalte und bestehenden Dateien werden dauerhaft eingefroren. Diese Entscheidung ist nicht umkehrbar. Nur Spaltenwechsel und neue Quittungen bleiben möglich. Jetzt verbindlich sperren und den öffentlichen Status übernehmen?" confirmLabel="Endgültig sperren" onClose={() => setOpen(false)} onConfirm={async () => { try {
        await lockCardAction(cardId, statusId);
        setOpen(false);
        router.refresh();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : "Sperren fehlgeschlagen.");
        setOpen(false);
    } }}/></section>;
}
