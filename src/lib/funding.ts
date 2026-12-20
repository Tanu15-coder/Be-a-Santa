import type { Entry, EntryStatus } from "../types/models";
import { addDays } from "./dates";
import { formatRupees } from "./money";
import { isOpen, remainingPaise } from "./scores";

// Donation checks and the "release" fields, shared by the donate Lambda and the Santa Fund payout.

export const MIN_DONATION_PAISE = 100;
/** The NGO orders within this many days of full funding. */
export const ORDER_WITHIN_DAYS = 3;
/** And uploads delivery proof within this many days of full funding. */
export const PROOF_WITHIN_DAYS = 15;

/** What an entry gets the day it is fully funded. */
export function fundedFields(today: string) {
  return {
    status: "Funded" as const,
    fundedAt: today,
    orderBy: addDays(today, ORDER_WITHIN_DAYS),
    proofDue: addDays(today, PROOF_WITHIN_DAYS),
  };
}

/**
 * Why this gift can't be taken, or null if it can. Pass entry null for a gift to the Santa Fund.
 * The donate Lambda checks this again inside its DynamoDB transaction condition.
 */
export function donationProblem(
  entry: Pick<Entry, "kind" | "status" | "amountAskedPaise" | "amountRaisedPaise"> | null,
  amountPaise: number,
): string | null {
  if (!Number.isInteger(amountPaise) || amountPaise < MIN_DONATION_PAISE) {
    return `Give at least ${formatRupees(MIN_DONATION_PAISE)}.`;
  }
  if (!entry) return null;
  const what = entry.kind === "Wish" ? "wish" : "demand";
  if (!isOpen(entry)) return `This ${what} isn't taking gifts any more.`;
  const left = remainingPaise(entry);
  if (amountPaise > left) return `Only ${formatRupees(left)} is left on this ${what}.`;
  return null;
}

export interface EntryFundingUpdate {
  amountRaisedPaise: number;
  status: EntryStatus;
  fundedAt?: string;
  orderBy?: string;
  proofDue?: string;
}

/** The fields to write on an entry after a gift. Throws with a message for the donor if the gift isn't allowed. */
export function applyDonation(
  entry: Pick<Entry, "kind" | "status" | "amountAskedPaise" | "amountRaisedPaise">,
  amountPaise: number,
  today: string,
): EntryFundingUpdate {
  const problem = donationProblem(entry, amountPaise);
  if (problem) throw new Error(problem);
  const raised = entry.amountRaisedPaise + amountPaise;
  if (raised >= entry.amountAskedPaise) return { amountRaisedPaise: raised, ...fundedFields(today) };
  return { amountRaisedPaise: raised, status: "PartlyFunded" };
}
