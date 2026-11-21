// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

import { MeetingLinkSelect } from "@/components/meetings/MeetingLinkSelect";
import { meetingOptions, cardMeetingInfo } from "@/lib/meetings/card-links";
import { activeRows } from "@/lib/trash-visibility";
import { and as trashAnd } from "drizzle-orm";
import { postedCardBookings } from "@/lib/cashbook/projection";
import { formatCents } from "@/lib/money";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  cards,
  cardBudgetPlans,
  attachments,
  attachmentFolders,
  boardCardFields,
  boardInstructionForms,
  boardStatuses,
  cardComments,
  cardActivity,
  inventoryLoans,
  locations,
  users,
} from "@/lib/db/schema";
import { officeCanMove } from "@/lib/board-move-policy";
import { requireUser } from "@/lib/auth";
import { getOfficeMoveRules, canEditBoard, canAccessBoard, canManageBoard, getBoardById } from "@/lib/authz";
import { getPriorities } from "@/lib/priorities";
import { getAccountBudgetCatalogs } from "@/lib/budget-title-catalog";
import { getAccounts } from "@/lib/accounts";
import { getCardAssignees } from "@/lib/assignees";
import { centsToInput } from "@/lib/money";
import { formatDateTime } from "@/lib/dates";
import { publicBaseUrl } from "@/lib/public-api";
import { CardLockControls } from "@/components/antrag/CardLockControls";
import { ReceiptSection } from "@/components/antrag/ReceiptSection";
import { CardActivity } from "@/components/antrag/CardActivity";
import { BudgetPlanEditor } from "@/components/antrag/BudgetPlanEditor";
import { CardEditor } from "@/components/antrag/CardEditor";
import { loadBudgetSnapshot } from "@/lib/card-budget-db";
import { maskHiddenCardFields } from "@/lib/card-field-projection";
import { CommentForm } from "@/components/antrag/CommentForm";
import { StatusSelect } from "@/components/antrag/StatusSelect";
import { AttachmentSlot, WeitereAttachments, AttachmentFolders } from "@/components/antrag/Attachments";
import { CreateInstructionButton } from "@/components/antrag/CreateInstructionButton";
import { Avatar } from "@/components/Avatar";
import { DeleteConfirm } from "@/components/DeleteConfirm";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge, StatusPill } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { Download, ExternalLink, CalendarPlus, MessageSquareText, BookOpenText, FilePlus2, Lock, LockKeyhole } from "lucide-react";
import type { AttachmentKind } from "@/lib/constants";
import { getFeedbackByCardId } from "@/lib/public-feedback-submission";
import { deleteCardAction, deleteCommentAction } from "./actions";
import { isCardAttachmentVisible } from "@/lib/card-attachment-visibility";
import { instructionTemplateVersion } from "@/lib/instruction-form";

function fmt(d: Date) {
  return formatDateTime(d, "medium");
}

export default async function AntragDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cardId = Number(id);
  if (!Number.isInteger(cardId)) notFound();
  const user = await requireUser();
  let [card] = await db.select().from(cards).where(trashAnd(activeRows.cards, eq(cards.id, cardId))).limit(1);
  if (!card) notFound();

  // Leihvorgang-Karte: immer die Leih-Detailansicht öffnen (egal ob man über
  // das Board oder das Inventar navigiert). Deren Guard prüft den Zugriff.
  const [linkedLoan] = await db
    .select({ id: inventoryLoans.id })
    .from(inventoryLoans)
    .where(trashAnd(activeRows.inventoryLoans, eq(inventoryLoans.cardId, cardId)))
    .limit(1);
  if (linkedLoan) redirect(`/intern/inventar/loan/${linkedLoan.id}`);

  const board = await getBoardById(card.boardId);
  if (!board || !(await canAccessBoard(user, board))) notFound();
  const linkedSession = board.isApplicationBoard ? await cardMeetingInfo(user,card.id) : null;
  const canMove = await canEditBoard(user, board);
  const canEdit = canMove && !card.lockedAt;
  const officeMoveRules = canEdit || card.archivedAt != null ? null : await getOfficeMoveRules(user, board);
  const budget = await loadBudgetSnapshot(card.id);
  card = budget.card;

  const [instructionForm] = await db
    .select()
    .from(boardInstructionForms)
    .where(eq(boardInstructionForms.boardId, board.id))
    .limit(1);

  const statuses = await db
    .select()
    .from(boardStatuses)
    .where(trashAnd(activeRows.boardStatuses, eq(boardStatuses.boardId, board.id)))
    .orderBy(asc(boardStatuses.position));

  const visibleRows = await db
    .select()
    .from(boardCardFields)
    .where(and(eq(boardCardFields.boardId, board.id), eq(boardCardFields.visible, true)))
    .orderBy(asc(boardCardFields.position));
  const visible = visibleRows.map((r) => r.fieldKey);
  const visibleSet = new Set(visible);
  if (board.attachmentFields == null || board.attachmentFields.includes("receipts")) visibleSet.add("receipts");
  const priorities = await getPriorities();
  const accounts = await getAccounts();

  const atts = await db
    .select()
    .from(attachments)
    .where(trashAnd(activeRows.attachments, eq(attachments.cardId, card.id)));
  const visibleAtts = atts.filter((attachment) =>
    isCardAttachmentVisible(attachment, visibleSet),
  );
  const folders = await db.select({ id: attachmentFolders.id, name: attachmentFolders.name })
    .from(attachmentFolders).where(trashAnd(activeRows.attachmentFolders, eq(attachmentFolders.cardId, card.id))).orderBy(asc(attachmentFolders.name));
  const slot = (k: AttachmentKind) => {
    const a = visibleAtts.find((x) => x.kind === k);
    return a ? { id: a.id, filename: a.filename, mime: a.mime, folderId: a.folderId } : null;
  };
  const otherVisible = visibleAtts
    .filter((a) => a.kind === "other" && a.uploadPurpose !== "receipt")
    .map((a) => ({
      id: a.id,
      filename: a.filename,
      mime: a.mime,
      uploadPurpose: a.uploadPurpose,
      folderId: a.folderId,
    }));
  // Hat der eingeloggte Nutzer ein Signatur-Zertifikat? (für den Signieren-Button)
  const hasCert = !!user.certP12Enc;

  // Zugewiesene (mehrere) separat aus card_assignees laden.
  const assignees = await getCardAssignees(card.id);
  // Ersteller-Name
  const userIds = [card.creatorUserId].filter((x): x is number => !!x);
  const userMap = new Map<
    number,
    { username: string; name: string | null; avatarPath: string | null }
  >();
  if (userIds.length) {
    const rows = await db
      .select({
        id: users.id,
        username: users.username,
        name: users.name,
        avatarPath: users.avatarPath,
      })
      .from(users)
      .where(inArray(users.id, userIds));
    rows.forEach((u) =>
      userMap.set(u.id, {
        username: u.username,
        name: u.name,
        avatarPath: u.avatarPath,
      }),
    );
  }
  const creator = card.creatorUserId
    ? {
        id: card.creatorUserId,
        username: userMap.get(card.creatorUserId)?.username ?? "?",
        name: userMap.get(card.creatorUserId)?.name ?? null,
        avatarPath: userMap.get(card.creatorUserId)?.avatarPath ?? null,
      }
    : null;
  const location = card.locationId
    ? (
        await db
          .select()
          .from(locations)
          .where(trashAnd(activeRows.locations, eq(locations.id, card.locationId)))
          .limit(1)
      )[0]
    : null;

  // Feedback-Karten haben eine eigene Statusseite; die Antragsroute liefert für
  // sie bewusst 404. Der interne Link muss deshalb mitziehen.
  //
  // Leih-Tracking-Karten haben GAR KEINEN Karten-Status-Link: Der öffentliche
  // Weg des Vorgangs hängt an `inventory_loans.token`
  // (/inventar/status/{token}) und steht auf der Vorgangsseite. Ihr
  // `cards.token` existiert nur, weil die Spalte NOT NULL ist; die
  // Antragsroute weist ihn inzwischen mit 404 ab — dann darf hier auch kein
  // Link mehr stehen, der ins Leere führt.
  const feedback = await getFeedbackByCardId(card.id);
  const statusLink =
    board.inventoryBoardId != null
      ? null
      : feedback
        ? `${publicBaseUrl()}/feedback/status/${card.token}`
        : `${publicBaseUrl()}/status/${card.token}`;
  const manage = (await canManageBoard(user, board));
  const bookings = await postedCardBookings(card.id);
  const [budgetPlan] = board.isApplicationBoard ? await db.select().from(cardBudgetPlans).where(trashAnd(activeRows.cardBudgetPlans, eq(cardBudgetPlans.cardId, card.id))) : [];

  const comments = await db
    .select({
      id: cardComments.id,
      body: cardComments.body,
      createdAt: cardComments.createdAt,
      userId: cardComments.userId,
      username: users.username,
      avatarPath: users.avatarPath,
    })
    .from(cardComments)
    .leftJoin(users, eq(users.id, cardComments.userId))
    .where(eq(cardComments.cardId, card.id))
    .orderBy(asc(cardComments.createdAt));

  const activity = await db
    .select({
      id: cardActivity.id,
      type: cardActivity.type,
      detail: cardActivity.detail,
      createdAt: cardActivity.createdAt,
      userId: cardActivity.userId,
      username: users.username,
      avatarPath: users.avatarPath,
    })
    .from(cardActivity)
    .leftJoin(users, eq(users.id, cardActivity.userId))
    .where(trashAnd(activeRows.cardActivity, eq(cardActivity.cardId, card.id)))
    .orderBy(desc(cardActivity.createdAt), desc(cardActivity.id));

  const currentStatus = statuses.find(s => s.id === card.statusId);
  const pendingLock = board.isApplicationBoard && !card.lockedAt && !!currentStatus?.isLockColumn;
  return (
    <div className="mx-auto max-w-detail">
      <PageHeader
        breadcrumbs={[{ label: "Boards", href: "/intern/boards" }, { label: board.name, href: `/intern/board/${board.id}` }, { label: card.title }]}
        title={card.title}
        badges={<>
          {currentStatus && <StatusPill tone="brand">{currentStatus.name}</StatusPill>}
          {card.lockedAt && <Badge tone="locked" icon={Lock}>Dauerhaft gesperrt</Badge>}
          {pendingLock && <Badge tone="danger" icon={LockKeyhole}>Sperre ausstehend</Badge>}
          {card.resubmittedAt && <Badge tone="warning" icon={FilePlus2}>Nachgereicht</Badge>}
          {feedback && <Badge icon={MessageSquareText}>Feedback</Badge>}
        </>}
        meta={<>
          <span>Erstellt {fmt(card.createdAt)}</span>
          <span>Geändert {fmt(card.updatedAt)}</span>
        </>}
        actions={visibleAtts.length > 0 ? (
          <a
            href={`/api/card/${card.id}/zip`}
            className="btn-secondary"
            title="Alle Dokumente dieses Antrags als ZIP herunterladen"
          >
            <Icon icon={Download} />
            Alle als ZIP
          </a>
        ) : undefined}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      {/* Seitenleiste: Status, Herkunft, Sitzung, Sperre */}
      <aside className="space-y-4 lg:sticky lg:top-20 lg:order-2" aria-label="Kartendetails">
      <section className="card divide-y divide-subtle text-sm">
        <div className="p-4">
          <label className="label">Status</label>
          <div>
            {canMove || statuses.some(status => officeCanMove(officeMoveRules, card.statusId, status.id)) ? <StatusSelect
              cardId={card.id}
              statuses={statuses.filter(status => canMove || status.id === card.statusId || officeCanMove(officeMoveRules, card.statusId, status.id)).map((s) => ({ id: s.id, name: s.name }))}
              current={card.statusId}
            /> : <span className="text-sm text-primary">{currentStatus?.name}</span>}
          </div>
        </div>
        <dl className="space-y-3 p-4">
          <div>
            <dt className="text-xs font-medium text-muted">Erstellt:</dt>
            <dd className="mt-0.5 text-primary">{fmt(card.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted">Letzte Änderung:</dt>
            <dd className="mt-0.5 text-primary">{fmt(card.updatedAt)}</dd>
          </div>
          {location && (
            <div>
              <dt className="text-xs font-medium text-muted">Herkunft (Standort):</dt>
              <dd className="mt-0.5 text-primary">{location.name}</dd>
            </div>
          )}
          {feedback && (
            <>
              <div>
                <dt className="text-xs font-medium text-muted">Herkunft:</dt>
                <dd className="mt-0.5 text-primary">Feedback</dd>
              </div>
              <div>
                {/* Snapshot-Name: bleibt auch dann korrekt, wenn der Bereich
                    später umbenannt oder gelöscht wurde. */}
                <dt className="text-xs font-medium text-muted">Bereich:</dt>
                <dd className="mt-0.5 text-primary">{feedback.areaName}</dd>
              </div>
            </>
          )}
          {canMove && statusLink && (
            <div>
              <dt className="text-xs font-medium text-muted">Status-Link:</dt>
              <dd className="mt-0.5">
                <a href={statusLink} className="inline-flex items-start gap-1 break-all text-link hover:underline" target="_blank" rel="noopener">
                  {statusLink}
                  <Icon icon={ExternalLink} size={14} className="mt-0.5" />
                </a>
              </dd>
            </div>
          )}
        </dl>
        <div className="p-4">
          <a href={`/intern/sitzungen?card=${card.id}`} className="inline-flex items-center gap-2 font-medium text-link hover:underline">
            <Icon icon={CalendarPlus} />
            Für eine Sitzung vorschlagen
          </a>
        </div>
      </section>

      <CardLockControls statusId={card.statusId} cardId={card.id} locked={!!card.lockedAt} pending={board.isApplicationBoard && !!statuses.find(s => s.id === card.statusId)?.isLockColumn} canEdit={canMove} />
      {board.isApplicationBoard && visible.includes("meeting") && <MeetingLinkSelect kind="card" id={card.id} revision={linkedSession!.revision} currentId={linkedSession!.id} currentLabel={linkedSession!.label} options={canMove?await meetingOptions(user):[]} canWrite={canMove} legacyDate={card.meeting}/>}

      {bookings.length > 0 && <section className="card p-4"><h2 className="flex items-center gap-2 text-sm font-semibold text-primary"><Icon icon={BookOpenText} className="text-muted" />Im Kassenbuch vorhandene Buchungen</h2><p className="mt-1 text-xs text-muted">Lesende Übersicht. Zum Öffnen des Vorgangs sind zusätzliche Kassenbuchrechte erforderlich.</p><div className="mt-3 space-y-2">{bookings.map(entry=><Link className="block rounded-lg border border-subtle p-3 text-small transition-colors duration-fast hover:border-neutral-300 hover:bg-surface-hover" key={entry.id} href={`/intern/kassenbuch/vorgang/${entry.id}`}><strong className="block font-semibold text-primary">{entry.bookingNumber ? <span className="font-mono">{entry.bookingNumber} · </span> : ""}<span className="tabular-nums">{formatCents(entry.data.amount)}</span> · HT {entry.data.budgetTitle}</strong><span className="mt-0.5 block text-secondary">{entry.data.holder} · {entry.data.purpose||"Kein Verwendungszweck"}</span><span className="mt-0.5 block text-xs text-muted">Anweisung erteilt: {entry.authorizedAt?fmt(entry.authorizedAt):"—"} · Buchungstag: {entry.bookingDate||"Noch nicht festgelegt"}{entry.correctsId?` · Korrektur zu #${entry.correctsId}`:""}</span></Link>)}</div></section>}
      </aside>

      <div className="min-w-0 space-y-6 lg:order-1">
      {/* Felder (Auto-Speichern) */}
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-primary">Felder</h2>
        <fieldset disabled={!canEdit} className="min-w-0">
        <CardEditor
          readOnly={!canEdit}
          budgetPositions={budget.rows.map((row) => ({ ...row,
            budgetTitle: visible.includes("budget_title") ? row.budgetTitle : null,
            description: visible.includes("budget_title") ? row.description : null,
            accountId: visible.includes("account") ? row.accountId : 0,
            requestedAmount: visible.includes("requested_amount") ? row.requestedAmount : null,
            approvedAmount: visible.includes("approved_amount") ? row.approvedAmount : null,
            actualAmount: visible.includes("actual_amount") ? row.actualAmount : null,
          }))}
          budgetRevision={card.budgetRevision}
          budgetMode={card.budgetMode}
          cardId={card.id}
          boardId={board.id}
          visible={board.isApplicationBoard?visible.filter(key=>key!=="meeting"):visible}
          initial={maskHiddenCardFields({
            title: card.title,
            applicant: card.applicant,
            submitterEmail: card.submitterEmail,
            budgetTitle: card.budgetTitle,
            number: card.number,
            deadline: card.deadline,
            meeting: card.meeting,
            decisionRef: card.decisionRef,
            instructionDate: card.instructionDate,
            transferDate: card.transferDate,
            requestedAmount: centsToInput(card.requestedAmount),
            approvedAmount: centsToInput(card.approvedAmount),
            actualAmount: centsToInput(card.actualAmount),
            priorityId: card.priorityId,
            accountId: card.accountId,
            notes: card.notes,
            applicantNote: card.applicantNote,
          }, new Set(visible))}
          creator={visible.includes("creator") ? creator : null}
          assignees={visible.includes("assignee") ? assignees : []}
          priorities={priorities}
          accounts={accounts}
          applicantLabel={feedback ? "Einreicher" : "Antragsteller"}
        />
        </fieldset>
      </section>

      {board.isApplicationBoard && <BudgetPlanEditor cardId={card.id} initial={budgetPlan?.allocations ?? []} revision={budgetPlan?.revision ?? 0} accounts={accounts} budgetCatalogs={await canEditBoard(user,board)?await getAccountBudgetCatalogs():{}} defaultAccountId={board.defaultAccountId} locked={!!card.lockedAt} readOnly={!await canEditBoard(user,board)} />}

      {/* Anhänge */}
      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-primary">Anhänge</h2>
        </div>
        <AttachmentFolders canEdit={canEdit} cardId={card.id} folders={folders} />
        {visible.includes("finance_request") && (
          <AttachmentSlot
            canEdit={canEdit}
            cardId={card.id}
            kind="finance_request"
            label="Finanzantrag (PDF)"
            accept="application/pdf,.pdf"
            current={slot("finance_request")}
            hasCert={hasCert}
            folders={folders}
          />
        )}
        {visible.includes("student_card") && (
          <AttachmentSlot
            canEdit={canEdit}
            cardId={card.id}
            kind="student_card"
            label="Studierendenausweis (PDF/PNG/JPG)"
            accept="application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg"
            current={slot("student_card")}
            hasCert={hasCert}
            folders={folders}
          />
        )}
        {visible.includes("annex_a") && (
          <AttachmentSlot
            canEdit={canEdit}
            cardId={card.id}
            kind="annex_a"
            label="Anlage A (PDF)"
            accept="application/pdf,.pdf"
            current={slot("annex_a")}
            hasCert={hasCert}
            folders={folders}
          />
        )}
        {visible.includes("annex_b") && (
          <AttachmentSlot
            canEdit={canEdit}
            cardId={card.id}
            kind="annex_b"
            label="Anlage B (PDF)"
            accept="application/pdf,.pdf"
            current={slot("annex_b")}
            hasCert={hasCert}
            folders={folders}
          />
        )}
        {(visible.includes("other_pdfs") ||
          instructionForm?.enabled ||
          otherVisible.length > 0) && (
          <WeitereAttachments
            canEdit={canEdit}
            cardId={card.id}
            items={otherVisible}
            hasCert={hasCert}
            folders={folders}
            allowUpload={visible.includes("other_pdfs")}
          />
        )}
        {canEdit && instructionForm?.enabled && (
          <div className="flex justify-end border-t border-subtle pt-4">
            <CreateInstructionButton
              cardId={card.id}
              boardId={board.id}
              templateVersion={instructionTemplateVersion(instructionForm)}
              hasCert={hasCert}
            />
          </div>
        )}
      </section>

      {(board.attachmentFields == null || board.attachmentFields.includes("receipts")) && <ReceiptSection cardId={card.id} canEdit={canEdit} canUpload={canMove} items={visibleAtts.filter(a => a.uploadPurpose === "receipt").map(a => ({id:a.id,filename:a.filename,mime:a.mime}))} />}

      {/* Kommentare */}
      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold text-primary">Kommentare</h2>
        {canEdit && <CommentForm cardId={card.id} />}
        <div className="space-y-3">
          {comments.length === 0 && (
            <p className="text-sm text-muted">Noch keine Kommentare.</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3 border-t border-subtle pt-3 first:border-t-0 first:pt-0">
              <Avatar
                username={c.username ?? "?"}
                src={c.userId && c.avatarPath ? `/api/avatar/${c.userId}` : null}
                size={32}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold text-primary">{c.username ?? "Unbekannt"}</span>
                  <span className="text-xs text-muted">{fmt(c.createdAt)}</span>
                  {canEdit && (manage || c.userId === user.id) && (
                    <div className="ml-auto">
                      <DeleteConfirm
                        action={deleteCommentAction.bind(null, card.id, c.id)}
                        requireWord={false}
                        compact
                        buttonLabel="Löschen"
                        buttonClassName="btn-secondary btn-sm"
                        title="Kommentar löschen"
                        message="Der Kommentar wird dauerhaft entfernt."
                      />
                    </div>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-primary">
                  {c.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <CardActivity activity={activity} visibleFields={visibleSet} applicationBoard={board.isApplicationBoard} />

      {/* Löschen */}
      {canEdit && <section className="card flex flex-col gap-3 border-danger-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-danger-800">Gefahrenzone</h2>
          <p className="mt-0.5 text-small text-muted">Die Karte kommt für 30 Tage in den Board-Papierkorb.</p>
        </div>
        <DeleteConfirm
          action={deleteCardAction.bind(null, card.id)}
          wordInModal
          buttonLabel="Karte löschen"
          buttonClassName="btn-danger-outline"
          title="Karte löschen"
          recycleBinMessage="Die Karte wird mit ihren Inhalten und Anhängen für 30 Tage in den Board-Papierkorb verschoben. Personen mit Schreibzugriff können sie dort wiederherstellen oder nach zusätzlicher Bestätigung endgültig löschen."
        />
      </section>}
      </div>
      </div>
    </div>
  );
}
