import { describe, expect, it } from "vitest";
import type { Entry, Ngo } from "../types/models";
import { describeDeadline, next26th, addDays } from "./dates";
import { formatPaise, parseRupees } from "./money";
import { amountProblem, checkFile, isWebLink, postingBlock } from "./rules";

const ngo = { status: "Approved", proofOverdue: false } as Ngo;
const demand = (status: Entry["status"]) => ({ kind: "Demand", status }) as Entry;

describe("money", () => {
  it("parses typed rupees into whole paise", () => {
    expect(parseRupees("₹1,200")).toBe(120000);
    expect(parseRupees("499.5")).toBe(49950);
    expect(parseRupees("19.99")).toBe(1999);
    for (const bad of ["", "abc", "-5", "1.234", "1e5"]) expect(parseRupees(bad)).toBeNull();
  });
  it("formats with Indian grouping, and paise only when there are some", () => {
    expect(formatPaise(50_000_00)).toBe("₹50,000");
    expect(formatPaise(250_50)).toBe("₹250.50");
  });
});

describe("dates", () => {
  it("finds the next 26th, across a year end", () => {
    expect(next26th("2026-12-20")).toBe("2026-12-26");
    expect(next26th("2026-12-26")).toBe("2026-12-26");
    expect(next26th("2026-12-27")).toBe("2027-01-26");
  });
  it("describes deadlines", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(describeDeadline("2026-12-21", "2026-12-20")).toBe("1 day left");
    expect(describeDeadline("2026-12-18", "2026-12-20")).toBe("2 days late");
  });
});

describe("posting rules", () => {
  it("allows three open demands, and frees a slot once one is funded", () => {
    const three = [demand("Open"), demand("PartlyFunded"), demand("Open")];
    expect(postingBlock(ngo, three, "Demand")).toMatch(/3 open demands/);
    expect(postingBlock(ngo, three, "Wish")).toBeNull();
    expect(postingBlock(ngo, [...three.slice(1), demand("Funded")], "Demand")).toBeNull();
  });
  it("blocks pending, suspended and overdue NGOs", () => {
    expect(postingBlock({ ...ngo, status: "Pending" }, [], "Wish")).toBeTruthy();
    expect(postingBlock({ ...ngo, status: "Suspended" }, [], "Wish")).toBeTruthy();
    expect(postingBlock({ ...ngo, proofOverdue: true }, [], "Wish")).toBeTruthy();
  });
  it("caps amounts at the exact limit", () => {
    expect(amountProblem("Wish", 5_000_00)).toBeNull();
    expect(amountProblem("Wish", 5_000_01)).toBeTruthy();
    expect(amountProblem("Demand", 50_000_00)).toBeNull();
    expect(amountProblem("Demand", 50_000_01)).toBeTruthy();
  });
  it("checks file size and type", () => {
    const file = (type: string, mb: number) => ({ name: "f", type, size: mb * 1024 * 1024 });
    expect(checkFile(file("image/png", 4), "photo")).toBeNull();
    expect(checkFile(file("image/png", 4.1), "photo")).toMatch(/limit is 4 MB/);
    expect(checkFile(file("video/mp4", 30), "media")).toBeNull();
    expect(checkFile(file("video/mp4", 5), "photo")).toBeTruthy();
    expect(checkFile(file("application/pdf", 1), "bill")).toBeNull();
  });
  it("only accepts web links", () => {
    expect(isWebLink("https://www.amazon.in/x")).toBe(true);
    expect(isWebLink("javascript:alert(1)")).toBe(false);
  });
});
