import type { Donation, FundLedgerRow } from "./backend/types";

/** One gift as the NGO that received it sees it: a name and a short donor ID, never an email. */
export interface NgoGift {
  id: string;
  entryId: string;
  donorName: string;
  /** Missing for a Santa Fund payout, which pools many people's gifts. */
  donorRef?: string;
  amountPaise: number;
  /** YYYY-MM-DD or a full timestamp. */
  givenOn: string;
}

/** Enough of the account id to tell two donors with the same name apart. */
export const donorRef = (donorId: string) => donorId.slice(0, 8).toUpperCase();

/** Paid gifts and Santa Fund payouts to these entries, newest first. */
export function giftsToEntries(
  entryIds: Iterable<string>,
  donations: Pick<Donation, "id" | "donorId" | "donorName" | "entryId" | "amountPaise" | "status" | "createdAt">[],
  ledger: Pick<FundLedgerRow, "id" | "type" | "entryId" | "amountPaise" | "day">[],
): NgoGift[] {
  const mine = new Set(entryIds);
  const gifts: NgoGift[] = [];
  for (const d of donations) {
    if (d.status !== "Paid" || !d.entryId || !mine.has(d.entryId)) continue;
    gifts.push({ id: d.id, entryId: d.entryId, donorName: d.donorName || "A donor", donorRef: donorRef(d.donorId), amountPaise: d.amountPaise, givenOn: d.createdAt });
  }
  for (const r of ledger) {
    if (r.type !== "Payout" || !r.entryId || !mine.has(r.entryId)) continue;
    gifts.push({ id: r.id, entryId: r.entryId, donorName: "Santa Fund", amountPaise: r.amountPaise, givenOn: r.day });
  }
  return gifts.sort((a, b) => b.givenOn.localeCompare(a.givenOn));
}
