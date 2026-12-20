import { parseDocCheck } from "../docCheck";
import type { Entry, FundState, Ngo, Role } from "../../types/models";
import type { Donation, FundLedgerRow } from "./types";

// Amplify returns null for every empty field. The pages expect empty fields to be missing.

type WithoutNulls<T> = { [K in keyof T as null extends T[K] ? never : K]: T[K] } & {
  [K in keyof T as null extends T[K] ? K : never]?: NonNullable<T[K]>;
};

export function withoutNulls<T extends object>(row: T): WithoutNulls<T> {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value != null)) as WithoutNulls<T>;
}

/** A new registration has no status or counters until an admin or the server sets them. */
export function toNgo(row: object): Ngo {
  const ngo = {
    about: "", has80G: false, childrenCount: 0, elderlyCount: 0, otherCount: 0, docKeys: [], introMediaKeys: [],
    status: "Pending", demandsCompleted: 0, demandsTotal: 0,
    ...withoutNulls(row),
  } as unknown as Ngo;
  // Stored as JSON text by the Lambda.
  return { ...ngo, docCheck: parseDocCheck(ngo.docCheck) };
}

export const toEntry = (row: object) => withoutNulls(row) as unknown as Entry;

export const toDonation = (row: object) => withoutNulls(row) as unknown as Donation;
export const toLedgerRow = (row: object) => withoutNulls(row) as unknown as FundLedgerRow;

export const toFundState = (row: object | null): FundState => ({ balancePaise: 0, ...withoutNulls(row ?? {}) });

/** An admin who signed up through the site is also in the Donor or NGO group, so Admin is checked first. */
export function roleFromGroups(groups: unknown): Role | null {
  if (!Array.isArray(groups)) return null;
  return (["Admin", "NGO", "Donor"] as const).find((role) => groups.includes(role)) ?? null;
}
