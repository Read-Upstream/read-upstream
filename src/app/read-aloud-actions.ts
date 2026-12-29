"use server";

import { revalidatePath } from "next/cache";
import { todayISO } from "@/lib/dates";
import { currentPerson } from "@/lib/members";
import { checkEntry } from "@/lib/read-aloud-rules";
import { addByHand, deleteByHand, editByHand } from "@/lib/read-alouds";

export type ReadAloudResult = { ok: boolean; message?: string };
const PAGE = "/me/read-alouds";
const TRY_AGAIN = "We couldn't save that just now. Please try again.";
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Adds an entry to your log (no id), or changes one. */
export async function saveReadAloud(id: string | null, input: { date: string; minutes: number | null; book: { title: string; author: string } }): Promise<ReadAloudResult> {
  const me = await currentPerson();
  if (!me) return { ok: false, message: "Please sign in again." };
  const checked = checkEntry(input, todayISO(), "member");
  if (!checked.ok) return { ok: false, message: checked.field === "date" && !input?.date ? "Choose the day." : checked.message };
  try {
    if (id === null) await addByHand(me.id, checked.entry);
    else if (!isId(id) || !(await editByHand(me.id, id, checked.entry))) return { ok: false, message: "That entry isn't in your log any more." };
  } catch (e) {
    console.error("saveReadAloud", e);
    return { ok: false, message: TRY_AGAIN };
  }
  revalidatePath(PAGE);
  return { ok: true };
}

export async function deleteReadAloud(id: string): Promise<ReadAloudResult> {
  const me = await currentPerson();
  if (!me) return { ok: false, message: "Please sign in again." };
  if (!isId(id)) return { ok: false, message: TRY_AGAIN };
  try {
    await deleteByHand(me.id, id);
  } catch (e) {
    console.error("deleteReadAloud", e);
    return { ok: false, message: "We couldn't delete that just now. Please try again." };
  }
  revalidatePath(PAGE);
  return { ok: true };
}
