import { describe, expect, it } from "vitest";
import { mockBackend as backend } from "./mock";

describe("mock backend, donor side", () => {
  it("hides pending NGOs and their entries from the public", async () => {
    const ngos = await backend.listApprovedNgos();
    expect(ngos.every((n) => n.status === "Approved")).toBe(true);
    expect(await backend.getNgo("ngo-sitara")).toBeNull();
  });

  it("ranks the leaderboard like the blueprint example", async () => {
    const rows = await backend.getNgoLeaderboard();
    expect(rows.map((r) => r.score)).toEqual([71.3, 56.7, 55]);
  });

  it("needs a donor to give", async () => {
    await expect(backend.donate({ target: "SantaFund", amountPaise: 100_00 })).rejects.toThrow("Log in as a donor");
  });

  it("takes gifts, fills a wish and records them under My gifts", async () => {
    await backend.signIn("donor@example.com", "x");
    const riya = (await backend.getWishFeed()).find((w) => w.beneficiaryFirstName === "Riya")!;
    await expect(backend.donate({ target: "Entry", entryId: riya.entryId, amountPaise: 5_000_00 })).rejects.toThrow("Only ₹600 is left");

    const result = await backend.donate({ target: "Entry", entryId: riya.entryId, amountPaise: riya.remainingPaise });
    expect(result.status).toBe("Funded");
    expect((await backend.getEntry(riya.entryId))?.orderBy).toBeTruthy();
    expect((await backend.getWishFeed()).some((w) => w.entryId === riya.entryId)).toBe(false);

    const before = (await backend.getFundState()).balancePaise;
    const fund = await backend.donate({ target: "SantaFund", amountPaise: 250_00 });
    expect(fund.fundBalancePaise).toBe(before + 250_00);
    expect((await backend.listFundLedger())[0]).toMatchObject({ type: "In", amountPaise: 250_00 });

    const mine = await backend.listMyDonations();
    expect(mine.slice(0, 2).map((d) => d.target)).toEqual(["SantaFund", "Entry"]);
  });
});
