// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio
"use server";
import { activeRows } from "@/lib/trash-visibility";
import { and as trashAnd } from "drizzle-orm";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { boards, boardStatuses } from "@/lib/db/schema";
import { requireBoardSettingsAccess } from "@/lib/authz";
export async function saveLockColumnsAction(boardId: number, _previous: {
    error?: string;
    success?: string;
}, data: FormData) {
    const { board } = await requireBoardSettingsAccess(boardId);
    if (!board.isApplicationBoard || board.inventoryBoardId != null)
        return { error: "Diese Einstellung ist nur auf Antragsboards verfügbar." };
    const ids = data.getAll("statusId").map(Number), completed = Number(data.get("completedStatusId")) || null, expired = Number(data.get("expiredStatusId")) || null, rejected = Number(data.get("rejectedStatusId")) || null;
    const statuses = await db.select({ id: boardStatuses.id }).from(boardStatuses).where(trashAnd(activeRows.boardStatuses, eq(boardStatuses.boardId, boardId)));
    if ([...ids, ...(completed ? [completed] : []), ...(expired ? [expired] : []), ...(rejected ? [rejected] : [])].some(id => !statuses.some(s => s.id === id)))
        return { error: "Bitte nur Spalten dieses Boards auswählen." };
    const finals = [completed, expired, rejected].filter((id): id is number => id != null);
    if (new Set(finals).size !== finals.length)
        return { error: "Zahlungsabschluss, Verfallen und Abgelehnt müssen unterschiedliche Spalten sein." };
    await db.transaction(async (tx) => {
        await tx.select({ id: boards.id }).from(boards).where(trashAnd(activeRows.boards, eq(boards.id, boardId))).for("update");
        await tx.update(boardStatuses).set({ isLockColumn: false }).where(eq(boardStatuses.boardId, boardId));
        if (ids.length)
            await tx.update(boardStatuses).set({ isLockColumn: true }).where(and(eq(boardStatuses.boardId, boardId), inArray(boardStatuses.id, ids)));
        await tx.update(boards).set({ completedStatusId: completed, expiredStatusId: expired, rejectedStatusId: rejected }).where(eq(boards.id, boardId));
    });
    revalidatePath(`/intern/board/${boardId}`, "layout");
    return { success: "Gespeichert." };
}
