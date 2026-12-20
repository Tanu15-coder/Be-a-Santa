import { describe, expect, it } from "vitest";
import type { Entry } from "../types/models";
import { applyDonation, donationProblem, fundedFields } from "./funding";
import { payoutDue, planPayout } from "./payout";
import { proofCheck } from "./proof";
import { rankDemands, rankWishes } from "./scores";
import { buildSeed } from "./seed";

const today = "2026-12-20";
const seed = buildSeed(today);
const byItem = (item: string) => seed.entries.find((e) => e.item === item)!;

describe("NGO demand score", () => {
  it("matches the Product Blueprint example, with the three parts for 'why this rank'", () => {
    const ranked = rankDemands(seed.entries, seed.ngos, today);
    expect(ranked.map((d) => [d.entry.item, d.score])).toEqual([
      ["Pillows", 71.3],
      ["Woollen blankets", 56.7],
      ["Winter shoes", 55],
    ]);
    expect(ranked.map((d) => d.rank)).toEqual([1, 2, 3]);
    const [b, , c] = ranked;
    expect([b.neglect, b.affordability, b.waiting]).toEqual([50, 20, 1.3]);
    expect([c.neglect, c.affordability, c.waiting]).toEqual([16.7, 25, 13.3]);
  });

  it("leaves out funded demands and NGOs that aren't Approved", () => {
    const ngos = seed.ngos.map((n) => (n.id === "ngo-gulmohar" ? { ...n, status: "Suspended" as const } : n));
    expect(rankDemands(seed.entries, ngos, today).map((d) => d.entry.item)).toEqual(["Woollen blankets", "Winter shoes"]);
  });

  it("counts waiting up to 30 days and puts the older demand first on a tie", () => {
    const base = { ...byItem("Pillows"), ngoId: "ngo-ujala" };
    const old = { ...base, id: "old", createdAt: "2026-10-01T04:30:00.000Z" };
    const older = { ...base, id: "older", createdAt: "2026-09-01T04:30:00.000Z" };
    const ranked = rankDemands([old, older], seed.ngos, today);
    expect(ranked.map((d) => d.entry.id)).toEqual(["older", "old"]);
    // Same cost, so no affordability points: 50 neglect + 0 + 20 waiting (capped).
    expect(ranked.map((d) => d.score)).toEqual([70, 70]);
  });
});

describe("wish feed score", () => {
  it("puts nearly finished, long-waiting wishes with a photo first", () => {
    const feed = rankWishes(seed.entries, today, seed.ngos);
    expect(feed).toHaveLength(6);
    expect(feed.every((w) => w.entry.status === "Open" || w.entry.status === "PartlyFunded")).toBe(true);
    // Largest remaining is the ₹1,169 jacket wish, so the ₹858 football wish gets a few points for remaining.
    const football = feed.find((w) => w.entry.item === "Football and shoes")!;
    expect([football.remaining, football.waiting, football.story, football.score]).toEqual([18.6, 14, 10, 42.6]);
    // Sahil: ₹134 left of the largest ₹1,169, 9 days, has a photo.
    const sahil = feed.find((w) => w.entry.beneficiaryFirstName === "Sahil")!;
    expect([sahil.remaining, sahil.waiting, sahil.story, sahil.score]).toEqual([62, 6, 10, 78]);
    // Riya has only ₹95 left, so she edges ahead of Sahil.
    expect(feed.slice(0, 2).map((w) => w.entry.beneficiaryFirstName)).toEqual(["Riya", "Sahil"]);
    for (let i = 1; i < feed.length; i++) expect(feed[i - 1].score).toBeGreaterThanOrEqual(feed[i].score);
  });
});

describe("Santa Fund payout", () => {
  it("funds B, skips A, funds C and leaves ₹9,000, never part-paying", () => {
    const plan = planPayout(seed.entries, seed.ngos, seed.fund.balancePaise, today);
    expect(plan.funded.map((l) => [l.item, l.amountPaise])).toEqual([["Pillows", 4_000_00], ["Winter shoes", 2_000_00]]);
    expect(plan.skipped.map((l) => l.item)).toEqual(["Woollen blankets"]);
    expect(plan.balanceAfterPaise).toBe(9_000_00);
    expect(plan.updates[byItem("Pillows").id]).toEqual({ amountRaisedPaise: 4_000_00, ...fundedFields(today) });
    expect(plan.updates[byItem("Woollen blankets").id]).toBeUndefined();
  });

  it("pays only the remaining amount of a part-funded demand", () => {
    const entries = seed.entries.map((e) => (e.item === "Woollen blankets" ? { ...e, amountRaisedPaise: 10_000_00, status: "PartlyFunded" as const } : e));
    const plan = planPayout(entries, seed.ngos, 3_000_00, today);
    expect(plan.funded.map((l) => [l.item, l.amountPaise])).toEqual([["Woollen blankets", 2_000_00]]);
    expect(plan.updates[byItem("Woollen blankets").id].amountRaisedPaise).toBe(12_000_00);
    expect(plan.balanceAfterPaise).toBe(1_000_00);
  });

  it("runs once a day unless forced", () => {
    expect(payoutDue({ lastPayoutDay: "2026-12-19" }, today)).toBe(true);
    expect(payoutDue({ lastPayoutDay: today }, today)).toBe(false);
    expect(payoutDue({ lastPayoutDay: today }, today, true)).toBe(true);
  });
});

describe("donations", () => {
  const wish = { kind: "Wish", status: "Open", amountAskedPaise: 1_200_00, amountRaisedPaise: 0 } as Entry;

  it("takes at least ₹1 and never more than what is left", () => {
    expect(donationProblem(wish, 99)).toBe("Give at least ₹1.");
    expect(donationProblem(wish, 150.5)).toBe("Give at least ₹1.");
    expect(donationProblem(wish, 100)).toBeNull();
    expect(donationProblem(wish, 1_200_00)).toBeNull();
    expect(donationProblem(wish, 1_200_01)).toBe("Only ₹1,200 is left on this wish.");
    expect(donationProblem({ ...wish, status: "Funded" }, 100)).toBe("This wish isn't taking gifts any more.");
    expect(donationProblem(null, 100)).toBeNull();
  });

  it("goes PartlyFunded, then Funded with order-by +3 and proof-due +15 days", () => {
    const first = applyDonation(wish, 600_00, today);
    expect(first).toEqual({ amountRaisedPaise: 600_00, status: "PartlyFunded" });
    const second = applyDonation({ ...wish, ...first }, 600_00, today);
    expect(second).toEqual({
      amountRaisedPaise: 1_200_00,
      status: "Funded",
      fundedAt: today,
      orderBy: "2026-12-23",
      proofDue: "2027-01-04",
    });
    expect(() => applyDonation({ ...wish, ...first }, 601_00, today)).toThrow("Only ₹600 is left on this wish.");
  });
});

describe("seed data", () => {
  it("keeps NGO counters in line with their demands and wishes within the caps", () => {
    for (const ngo of seed.ngos) {
      const demands = seed.entries.filter((e) => e.ngoId === ngo.id && e.kind === "Demand");
      expect(demands).toHaveLength(ngo.demandsTotal);
      expect(demands.filter((e) => e.status === "Delivered" || e.status === "Closed")).toHaveLength(ngo.demandsCompleted);
    }
    for (const e of seed.entries) {
      expect(e.amountRaisedPaise).toBeLessThanOrEqual(e.amountAskedPaise);
      expect(e.amountAskedPaise).toBeLessThanOrEqual(e.kind === "Wish" ? 5_000_00 : 50_000_00);
    }
    expect(seed.ledger.reduce((sum, row) => sum + row.amountPaise, 0)).toBe(seed.fund.balancePaise);
  });
});

describe("delivery proof", () => {
  it("matches Rekognition labels to the item keyword, ignoring case", () => {
    expect(proofCheck("Blanket", ["Indoors", "quilt"], "proof/a.jpg")).toBe("Match");
    expect(proofCheck("Blanket", ["Chair", "Furniture"], "proof/a.jpg")).toBe("Mismatch");
    expect(proofCheck("Other", ["Pillow"], "proof/a.jpg")).toBe("Manual");
    expect(proofCheck("Shoes", [], "proof/a.mp4")).toBe("Manual");
  });
});
