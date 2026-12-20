import type { Entry, FundState, Ngo } from "../types/models";
import { fundedFields } from "./funding";
import { rankDemands } from "./scores";

// The daily Santa Fund payout, without the DynamoDB writes. runSantaFundPayout calls planPayout,
// then writes each funded line in its own transaction (balance down with condition balance >= amount,
// entry set to fundedFields, Payout ledger row) and sets FundState.lastPayoutDay = today.

export interface PayoutLine {
  entryId: string;
  item: string;
  ngoName: string;
  amountPaise: number;
  score: number;
}

export interface PayoutPlan {
  funded: PayoutLine[];
  skipped: PayoutLine[];
  balanceAfterPaise: number;
  /** The fields to write on each funded entry, by entry id. */
  updates: Record<string, Pick<Entry, "amountRaisedPaise"> & ReturnType<typeof fundedFields>>;
}

/** The payout runs once a day; the admin button can force a second run. */
export function payoutDue(fund: Pick<FundState, "lastPayoutDay">, today: string, force = false): boolean {
  return force || fund.lastPayoutDay !== today;
}

/**
 * Goes down the NGO leaderboard from the top and fully funds every demand the balance can still cover.
 * Never part-pays: a demand that costs more than what is left is skipped, and the next one is tried.
 */
export function planPayout(entries: Entry[], ngos: Ngo[], balancePaise: number, today: string): PayoutPlan {
  const plan: PayoutPlan = { funded: [], skipped: [], balanceAfterPaise: balancePaise, updates: {} };
  for (const d of rankDemands(entries, ngos, today)) {
    const line: PayoutLine = {
      entryId: d.entry.id,
      item: d.entry.item,
      ngoName: d.entry.ngoName,
      amountPaise: d.remainingPaise,
      score: d.score,
    };
    if (d.remainingPaise > plan.balanceAfterPaise) {
      plan.skipped.push(line);
      continue;
    }
    plan.balanceAfterPaise -= d.remainingPaise;
    plan.funded.push(line);
    plan.updates[d.entry.id] = { amountRaisedPaise: d.entry.amountAskedPaise, ...fundedFields(today) };
  }
  return plan;
}
