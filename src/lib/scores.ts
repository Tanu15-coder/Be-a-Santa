import type { Entry, Ngo } from "../types/models";
import { daysBetween } from "./dates";

// Scores from the Product Blueprint and Build Spec. Pure functions with no AWS calls, so the
// Lambdas (getNgoLeaderboard, getWishFeed, runSantaFundPayout) and the pages share one copy.

export const DEMAND_WEIGHTS = { neglect: 50, affordability: 30, waiting: 20 } as const;
export const WISH_WEIGHTS = { remaining: 70, waiting: 20, story: 10 } as const;
/** Waiting counts up to this many days, then stays at full marks. */
export const WAITING_CAP_DAYS = 30;

export const remainingPaise = (e: Pick<Entry, "amountAskedPaise" | "amountRaisedPaise">) =>
  Math.max(0, e.amountAskedPaise - e.amountRaisedPaise);

/** Still taking gifts. */
export const isOpen = (e: Pick<Entry, "status">) => e.status === "Open" || e.status === "PartlyFunded";

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function waitingFactor(createdAt: string, today: string): number {
  return clamp01(daysBetween(createdAt, today) / WAITING_CAP_DAYS);
}

/** 1 when the NGO has completed none of its demands, 0 when it has completed all of them. */
export function neglectFactor(ngo: Pick<Ngo, "demandsCompleted" | "demandsTotal">): number {
  if (ngo.demandsTotal <= 0) return 1;
  return clamp01(1 - ngo.demandsCompleted / ngo.demandsTotal);
}

/** Older first, then by id, so equal scores always come out in the same order. */
const olderFirst = (a: Entry, b: Entry) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

export interface RankedDemand {
  entry: Entry;
  rank: number;
  remainingPaise: number;
  /** Out of 100, rounded to one decimal. */
  score: number;
  /** "Why this rank": points out of 50, 30 and 20, each rounded to one decimal. */
  neglect: number;
  affordability: number;
  waiting: number;
}

/**
 * The NGO leaderboard: every open demand of an Approved NGO, highest score first.
 * Score = 50 N + 30 A + 20 W, where N = 1 − completed ÷ total demands of the NGO,
 * A = 1 − remaining ÷ the largest remaining among these demands, W = days open ÷ 30, capped at 1.
 */
export function rankDemands(entries: Entry[], ngos: Ngo[], today: string): RankedDemand[] {
  const ngoById = new Map(ngos.map((n) => [n.id, n]));
  const open = entries.filter(
    (e) => e.kind === "Demand" && isOpen(e) && ngoById.get(e.ngoId)?.status === "Approved" && remainingPaise(e) > 0,
  );
  const largest = Math.max(1, ...open.map(remainingPaise));

  const scored = open.map((entry) => {
    const left = remainingPaise(entry);
    const n = DEMAND_WEIGHTS.neglect * neglectFactor(ngoById.get(entry.ngoId)!);
    const a = DEMAND_WEIGHTS.affordability * (1 - left / largest);
    const w = DEMAND_WEIGHTS.waiting * waitingFactor(entry.createdAt, today);
    return {
      entry,
      rank: 0,
      remainingPaise: left,
      score: round1(n + a + w),
      neglect: round1(n),
      affordability: round1(a),
      waiting: round1(w),
    };
  });

  scored.sort((x, y) => y.score - x.score || olderFirst(x.entry, y.entry));
  scored.forEach((d, i) => (d.rank = i + 1));
  return scored;
}

export interface RankedWish {
  entry: Entry;
  rank: number;
  remainingPaise: number;
  /** Out of 100, rounded to one decimal. */
  score: number;
  /** Points out of 70, 20 and 10, each rounded to one decimal. */
  remaining: number;
  waiting: number;
  story: number;
}

/**
 * The wish feed order: every open wish, highest score first. It only orders the feed.
 * Score = 70 R + 20 W + 10 S, where R = 1 − remaining ÷ the largest remaining among these wishes,
 * W as for demands, and S = 1 when the wish has a photo or video.
 * Pass ngos to leave out wishes of NGOs that aren't Approved.
 */
export function rankWishes(entries: Entry[], today: string, ngos?: Ngo[]): RankedWish[] {
  const approved = ngos && new Set(ngos.filter((n) => n.status === "Approved").map((n) => n.id));
  const open = entries.filter(
    (e) => e.kind === "Wish" && isOpen(e) && remainingPaise(e) > 0 && (!approved || approved.has(e.ngoId)),
  );
  const largest = Math.max(1, ...open.map(remainingPaise));

  const scored = open.map((entry) => {
    const left = remainingPaise(entry);
    const r = WISH_WEIGHTS.remaining * (1 - left / largest);
    const w = WISH_WEIGHTS.waiting * waitingFactor(entry.createdAt, today);
    const s = entry.mediaKey ? WISH_WEIGHTS.story : 0;
    return {
      entry,
      rank: 0,
      remainingPaise: left,
      score: round1(r + w + s),
      remaining: round1(r),
      waiting: round1(w),
      story: s,
    };
  });

  scored.sort((x, y) => y.score - x.score || olderFirst(x.entry, y.entry));
  scored.forEach((d, i) => (d.rank = i + 1));
  return scored;
}
