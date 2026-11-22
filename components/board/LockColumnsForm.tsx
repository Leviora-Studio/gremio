// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio
"use client";
import { useActionState, useState } from "react";
import { Select } from "@/components/Select";
import { saveLockColumnsAction } from "@/app/intern/board/[id]/einstellungen/lock-actions";
export function LockColumnsForm({ boardId, statuses, completedStatusId, expiredStatusId = null, rejectedStatusId = null }: {
    boardId: number;
    statuses: {
        id: number;
        name: string;
        isLockColumn: boolean;
    }[];
    completedStatusId: number | null;
    expiredStatusId?: number | null;
    rejectedStatusId?: number | null;
}) {
    const [state, action, pending] = useActionState(saveLockColumnsAction.bind(null, boardId), {} as {
        error?: string;
        success?: string;
    });
    const [selected, setSelected] = useState(statuses.filter(s => s.isLockColumn).map(s => s.id));
    const [completed, setCompleted] = useState(completedStatusId ? String(completedStatusId) : "");
    const [expired, setExpired] = useState(expiredStatusId ? String(expiredStatusId) : "");
    const [rejected, setRejected] = useState(rejectedStatusId ? String(rejectedStatusId) : "");
    return <form noValidate action={action} onReset={event => event.preventDefault()} className="space-y-4"><p className="text-sm text-slate-600">Karten in Sperrspalten müssen ausdrücklich endgültig gesperrt werden. Erst dann wird der neue Status öffentlich. Bereits gesperrte Karten bleiben beim Verschieben dauerhaft gesperrt.</p><fieldset disabled={pending}><legend className="label">Sperrspalten</legend><div className="grid gap-2 sm:grid-cols-2">{statuses.map(s => <label key={s.id} className="flex gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="checkbox" name="statusId" value={s.id} checked={selected.includes(s.id)} onChange={e => setSelected(e.target.checked ? [...selected, s.id] : selected.filter(id => id !== s.id))}/>{s.name}</label>)}</div></fieldset><div><label className="label">Zahlungen abgeschlossen</label><Select name="completedStatusId" value={completed} onChange={setCompleted} options={[{ value: "", label: "Keine Abschlussspalte" }, ...statuses.map(s => ({ value: String(s.id), label: s.name }))]}/><p className="mt-1 text-sm text-slate-500">In dieser Spalte sind alle Zahlungen des Antrags abgeschlossen.</p></div><div><label className="label">Verfallen</label><Select name="expiredStatusId" value={expired} onChange={setExpired} options={[{ value: "", label: "Keine Verfallen-Spalte" }, ...statuses.map(s => ({ value: String(s.id), label: s.name }))]}/><p className="mt-1 text-sm text-slate-500">Anträge in dieser Spalte zählen in den kontobasierten Finanzübersichten nicht mehr mit ihrer Einplanung.</p></div><div><label className="label">Abgelehnt</label><Select name="rejectedStatusId" value={rejected} onChange={setRejected} options={[{ value: "", label: "Keine Abgelehnt-Spalte" }, ...statuses.map(s => ({ value: String(s.id), label: s.name }))]}/><p className="mt-1 text-sm text-slate-500">Abgelehnte Anträge zählen ebenfalls nicht in den Live-Ausgaben. Karten mit Buchungen im Kassenbuch können weder nach „Verfallen“ noch nach „Abgelehnt“ verschoben werden. Ein Antragsboard lässt sich zum Jahresabschluss nur sperren, wenn alle Karten in „Zahlungen abgeschlossen“, „Verfallen“ oder „Abgelehnt“ stehen.</p></div><button disabled={pending} className="btn-primary">Speichern</button>{state.error && <p role="alert" className="text-red-700">{state.error}</p>}{state.success && <p role="status" className="text-green-700">{state.success}</p>}</form>;
}
