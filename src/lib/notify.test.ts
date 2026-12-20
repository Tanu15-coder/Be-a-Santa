import { describe, expect, it } from "vitest";
import { buildNotifications, notifiableChange, notificationId, notificationText } from "./notify";

const wish = { id: "e1", item: "Jacket", kind: "Wish" as const, status: "Funded" as const, beneficiaryFirstName: "Riya", ngoName: "Gulmohar Bal Ashram" };
const demand = { ...wish, id: "e2", kind: "Demand" as const, item: "40 blankets", beneficiaryFirstName: undefined };

describe("notifiableChange", () => {
  it("fires when the status moves to Funded, Ordered, Delivered or Flagged", () => {
    expect(notifiableChange({ status: "PartlyFunded" }, { status: "Funded" })).toBe("Funded");
    expect(notifiableChange({ status: "Funded" }, { status: "Ordered" })).toBe("Ordered");
    expect(notifiableChange({ status: "Ordered" }, { status: "Delivered" })).toBe("Delivered");
    expect(notifiableChange({ status: "Ordered" }, { status: "Flagged" })).toBe("Flagged");
  });

  it("ignores other statuses, unchanged statuses and deletes", () => {
    expect(notifiableChange({ status: "Open" }, { status: "PartlyFunded" })).toBeNull();
    expect(notifiableChange({ status: "Funded" }, { status: "Funded" })).toBeNull();
    expect(notifiableChange({ status: "Funded" }, undefined)).toBeNull();
  });

  it("treats a brand-new row as a change", () => {
    expect(notifiableChange(undefined, { status: "Funded" })).toBe("Funded");
    expect(notifiableChange(undefined, { status: "Open" })).toBeNull();
  });
});

describe("notificationText", () => {
  it("names the wish by first name and tells each side what happened", () => {
    expect(notificationText(wish, "Funded", "donor")).toBe("Riya's Jacket at Gulmohar Bal Ashram is fully funded, thanks to you.");
    expect(notificationText(wish, "Funded", "ngo")).toContain("Order it within 3 days");
    expect(notificationText(demand, "Delivered", "donor")).toBe("40 blankets has been delivered. See the photo on My gifts.");
  });
});

describe("buildNotifications", () => {
  it("writes one row for the NGO and one per distinct donor, with stable ids", () => {
    const rows = buildNotifications(wish, "Funded", "ngo-owner", ["d1", "d2", "d1"]);
    expect(rows.map((r) => r.userId)).toEqual(["ngo-owner", "d1", "d2"]);
    expect(rows[1].id).toBe(notificationId("e1", "Funded", "d1"));
    expect(rows[0].text).not.toBe(rows[1].text);
  });

  it("still tells donors when the NGO owner is unknown", () => {
    expect(buildNotifications(demand, "Ordered", undefined, ["d1"]).map((r) => r.userId)).toEqual(["d1"]);
  });
});
