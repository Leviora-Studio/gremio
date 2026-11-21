// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio
"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { uploadResultProtocol } from "@/lib/meetings/result-protocol";
import { linkCardMeeting } from "@/lib/meetings/card-links";
import { setCashbookMeeting } from "@/lib/cashbook/documents";
export async function uploadResultProtocolAction(meetingId:number,revision:number,_previous:{error?:string;success?:string},form:FormData) {
  const user=await requireUser();try{const file=form.get("file");if(!(file instanceof File))throw new Error("Bitte ein PDF auswählen.");await uploadResultProtocol(user,meetingId,revision,file);revalidatePath("/intern/sitzungen","layout");revalidatePath("/intern/kassenbuch","layout");return {success:"Ergebnisprotokoll gespeichert. Verknüpfte Kassenbücher werden automatisch ergänzt."};}catch(error){return {error:error instanceof Error?error.message:"Upload fehlgeschlagen."};}
}
export async function linkCardMeetingAction(cardId:number,meetingId:number|null,revision:number){const user=await requireUser();try{await linkCardMeeting(user,cardId,meetingId,revision);revalidatePath("/intern","layout");return {ok:true};}catch(error){return {error:error instanceof Error?error.message:"Verknüpfung fehlgeschlagen."};}}
export async function setCashbookMeetingAction(entryId:number,meetingId:number|null,revision:number){const user=await requireUser();try{await setCashbookMeeting(user,entryId,meetingId,revision);revalidatePath("/intern/kassenbuch","layout");return {ok:true};}catch(error){return {error:error instanceof Error?error.message:"Verknüpfung fehlgeschlagen."};}}
