// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio
import {test,after} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {and,eq} from "drizzle-orm";
import {db,pool} from "../lib/db";
import * as s from "../lib/db/schema";
import {createBoardFromTemplate} from "../lib/boards";
import {moveToTrash} from "../lib/trash";
import {addYearAccount,createFiscalYear,removeYearAccount,yearAccountRemovalBlockers} from "../lib/fiscal-years";
after(()=>pool.end());

test("an account leaves a fiscal year only while its cashbook and finance overview are still empty",async()=>{
 assert.match(new URL(process.env.DATABASE_URL!).pathname,/^\/gremio_workflows_test_/);
 const suffix=randomUUID(),Y=3000+Math.floor(Math.random()*5000);
 const [admin,member]=await db.insert(s.users).values([{username:`remove-admin-${suffix}`,role:"admin" as const},{username:`remove-member-${suffix}`,role:"user" as const}]).returning();
 const [empty,planned,booked,used]=await db.insert(s.accounts).values(["leer","plan","buchung","board"].map(name=>({name:`${name} ${suffix}`}))).returning();
 const yearId=await createFiscalYear(admin,Y);
 for(const account of [empty,planned,booked,used])await addYearAccount(admin,yearId,account.id);
 const book=async(accountId:number)=>(await db.select().from(s.cashbooks).where(and(eq(s.cashbooks.accountId,accountId),eq(s.cashbooks.year,Y))))[0];
 const finance=async(accountId:number)=>(await db.select().from(s.financeBoards).where(and(eq(s.financeBoards.accountId,accountId),eq(s.financeBoards.year,Y))))[0];
 const member_=async(accountId:number)=>(await db.select().from(s.fiscalYearAccounts).where(and(eq(s.fiscalYearAccounts.fiscalYearId,yearId),eq(s.fiscalYearAccounts.accountId,accountId)))).length;

 // Individually deleting a year cashbook or finance overview is not possible.
 const emptyBook=await book(empty.id),emptyFinance=await finance(empty.id);
 await assert.rejects(moveToTrash(admin,"cashbook",emptyBook.id,"LÖSCHEN",{cashbookName:emptyBook.name}),/Jahre-Übersicht/);
 await assert.rejects(moveToTrash(admin,"finance",emptyFinance.id,"LÖSCHEN",{financeName:emptyFinance.name}),/Jahre-Übersicht/);

 // Empty: removable with the typed word, by admins only; cashbook and overview disappear.
 assert.deepEqual(await yearAccountRemovalBlockers(yearId,empty.id),[]);
 await assert.rejects(removeYearAccount(member,yearId,empty.id,"ENTFERNEN"),/Administrationskonten/);
 await assert.rejects(removeYearAccount(admin,yearId,empty.id,"entfernen"),/ENTFERNEN/);
 await removeYearAccount(admin,yearId,empty.id,"ENTFERNEN");
 assert.equal(await member_(empty.id),0);
 assert.equal(await book(empty.id),undefined);assert.equal(await finance(empty.id),undefined);
 await addYearAccount(admin,yearId,empty.id);
 assert.ok(await book(empty.id),"re-adding creates a fresh cashbook and overview");

 // Anything attached blocks the removal for good.
 await db.insert(s.financePlanItems).values({financeBoardId:(await finance(planned.id)).id,kind:"expense",haushaltstitel:"1200",title:"Material",plannedAmount:1000,position:0});
 await assert.rejects(removeYearAccount(admin,yearId,planned.id,"ENTFERNEN"),/Haushaltsplan/);
 await db.insert(s.cashbookEntries).values({cashbookId:(await book(booked.id)).id,creatorId:admin.id,role:"speaker",data:{cardId:null,business:true,number:"G-1",receiptIds:[],amount:100,budgetTitle:"1200",holder:"x",iban:"DE89370400440532013000",bank:"b",purpose:"",place:"",date:""}});
 await assert.rejects(removeYearAccount(admin,yearId,booked.id,"ENTFERNEN"),/Vorgänge/);
 const boardId=await createBoardFromTemplate(admin.id,`Board ${suffix}`,null,null,{attachmentFields:["receipts"],fiscalYearId:yearId});
 await db.insert(s.boardAccounts).values({boardId,accountId:used.id});
 await assert.rejects(removeYearAccount(admin,yearId,used.id,"ENTFERNEN"),/Antragsboards des Jahres freigegeben/);
 for(const account of [planned,booked,used])assert.equal(await member_(account.id),1,"blocked accounts stay in the year");
 assert.ok(await book(booked.id),"blocked removal deletes nothing");
});
