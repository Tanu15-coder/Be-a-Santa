import { describe, expect, it } from "vitest";
import { giftsToEntries } from "./gifts";

const gift = (id: string, entryId: string | undefined, more = {}) => ({
  id, entryId, donorId: "41d34d8a-0071::41d34d8a-0071", donorName: "Priya", amountPaise: 500_00, status: "Paid" as const, createdAt: "2026-12-19T06:00:00.000Z", ...more,
});

describe("giftsToEntries", () => {
  it("lists only paid gifts to the NGO's own entries", () => {
    const rows = giftsToEntries(["a"], [gift("1", "a"), gift("2", "b"), gift("3", undefined), gift("4", "a", { status: "Failed" })], []);
    expect(rows.map((r) => r.id)).toEqual(["1"]);
    expect(rows[0]).toMatchObject({ donorName: "Priya", donorRef: "41D34D8A", amountPaise: 500_00 });
  });

  it("adds Santa Fund payouts, newest first, without a donor ID", () => {
    const ledger = [
      { id: "p", type: "Payout" as const, entryId: "a", amountPaise: 100_00, day: "2026-12-20" },
      { id: "in", type: "In" as const, entryId: undefined, amountPaise: 100_00, day: "2026-12-20" },
    ];
    const rows = giftsToEntries(["a"], [gift("1", "a", { donorName: undefined })], ledger);
    expect(rows.map((r) => [r.id, r.donorName, r.donorRef])).toEqual([["p", "Santa Fund", undefined], ["1", "A donor", "41D34D8A"]]);
  });
});
