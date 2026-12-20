import { describe, expect, it } from "vitest";
import { roleFromGroups, toEntry, toFundState, toNgo } from "./convert";

describe("rows from Amplify", () => {
  it("treats a new NGO with no status as Pending", () => {
    const ngo = toNgo({ id: "1", name: "A", status: null, demandsTotal: null, docKeys: null });
    expect(ngo).toMatchObject({ name: "A", status: "Pending", demandsTotal: 0, docKeys: [] });
    expect(toNgo({ status: "Approved", demandsTotal: 2 })).toMatchObject({ status: "Approved", demandsTotal: 2 });
  });
  it("drops empty fields but keeps zero and false", () => {
    expect(toEntry({ id: "1", proofKey: null, amountRaisedPaise: 0 })).toEqual({ id: "1", amountRaisedPaise: 0 });
  });
  it("reads a fund that has no row yet as empty", () => {
    expect(toFundState(null)).toEqual({ balancePaise: 0 });
  });
});

describe("roleFromGroups", () => {
  it("prefers Admin, and has no role without a known group", () => {
    expect(roleFromGroups(["Donor", "Admin"])).toBe("Admin");
    expect(roleFromGroups(["NGO"])).toBe("NGO");
    expect(roleFromGroups(undefined)).toBeNull();
    expect(roleFromGroups(["ap-south-1_x_Google"])).toBeNull();
  });
});
