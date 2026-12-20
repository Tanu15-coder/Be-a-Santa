import type { Entry, FundState, Ngo, Role } from "../../types/models";

// Amplify returns null for every empty field. The pages expect empty fields to be missing.

function withoutNulls(row: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value != null));
}

/** A new registration has no status or counters until an admin or the server sets them. */
export function toNgo(row: object): Ngo {
  return {
    about: "", has80G: false, childrenCount: 0, elderlyCount: 0, otherCount: 0, docKeys: [], introMediaKeys: [],
    status: "Pending", demandsCompleted: 0, demandsTotal: 0,
    ...withoutNulls(row),
  } as unknown as Ngo;
}

export const toEntry = (row: object) => withoutNulls(row) as unknown as Entry;

export const toFundState = (row: object | null): FundState => ({ balancePaise: 0, ...withoutNulls(row ?? {}) });

/** An admin who signed up through the site is also in the Donor or NGO group, so Admin is checked first. */
export function roleFromGroups(groups: unknown): Role | null {
  if (!Array.isArray(groups)) return null;
  return (["Admin", "NGO", "Donor"] as const).find((role) => groups.includes(role)) ?? null;
}
