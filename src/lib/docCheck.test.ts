import { describe, expect, it } from "vitest";
import { checkDocumentText, findDates, parseDocCheck, textractCanRead, type TypedDetails } from "./docCheck";

const typed: TypedDetails = { name: "Gulmohar Bal Ashram Trust", regNumber: "JPR/123/2015", pan: "AAATG1234K", darpanId: "RJ/2017/0123456" };
const certificate = [
  "OFFICE OF THE REGISTRAR, JAIPUR",
  "Certificate of Registration",
  "GULMOHAR BAL ASHRAM TRUST",
  "Registration No: JPR/123/2015",
  "PAN: AAATG1234K",
  "NGO Darpan Unique ID RJ / 2017 / 0123456",
  "Date of registration 05/03/2015",
  "Valid up to 4 March 2030",
].join("\n");
const result = (text: string, details = typed) =>
  Object.fromEntries(checkDocumentText(details, text, "2026-12-20", { read: 1, failed: 0 }).fields.map((f) => [f.field, f.result]));

describe("checkDocumentText", () => {
  it("is clear when every typed detail is in the document", () => {
    const check = checkDocumentText(typed, certificate, "2026-12-20", { read: 1, failed: 0 });
    expect(check.status).toBe("Clear");
    expect(result(certificate)).toEqual({ Name: "Match", Registration: "Match", PAN: "Match", Darpan: "Match", Validity: "Match" });
    expect(check.dates).toEqual(["2015-03-05", "2030-03-04"]);
  });

  it("flags a different PAN and registration number and shows what was found", () => {
    const text = certificate.replace("AAATG1234K", "AAATG9999Z").replace("JPR/123/2015", "JPR/999/2015");
    const check = checkDocumentText(typed, text, "2026-12-20", { read: 1, failed: 0 });
    expect(check.status).toBe("NeedsLook");
    const pan = check.fields.find((f) => f.field === "PAN")!;
    expect(pan).toMatchObject({ result: "Mismatch", typed: "AAATG1234K", found: "AAATG9999Z" });
    expect(check.fields.find((f) => f.field === "Registration")).toMatchObject({ result: "Mismatch", found: "JPR/999/2015" });
  });

  it("flags an expired certificate", () => {
    const text = certificate.replace("4 March 2030", "4 March 2020");
    expect(checkDocumentText(typed, text, "2026-12-20", { read: 1, failed: 0 }).fields.at(-1)).toMatchObject({
      field: "Validity", result: "Mismatch", note: "Expired on 2020-03-04.",
    });
  });

  it("accepts a name with small differences and ignores spacing and case in numbers", () => {
    const text = certificate.replace("GULMOHAR BAL ASHRAM TRUST", "Gulmohar Bal-Ashram Charitable Trust");
    expect(result(text, { ...typed, regNumber: "jpr 123 2015" })).toMatchObject({ Name: "Match", Registration: "Match" });
  });

  it("says not found when a typed number is missing, and not typed when the box was empty", () => {
    const text = "GULMOHAR BAL ASHRAM TRUST\nRegistration No: JPR/123/2015";
    expect(result(text, { ...typed, pan: undefined })).toMatchObject({ PAN: "NotGiven", Darpan: "NotFound" });
  });

  it("is unreadable when Textract found no text", () => {
    expect(checkDocumentText(typed, "", "2026-12-20", { read: 0, failed: 1 }).status).toBe("Unreadable");
  });
});

describe("helpers", () => {
  it("reads Indian day-first dates", () => {
    expect(findDates("Issued 05-03-2019, renewed 1st April 2024")).toEqual(["2019-03-05", "2024-04-01"]);
  });
  it("knows which files Textract can read", () => {
    expect(["a.pdf", "b.JPG", "c.png"].every(textractCanRead)).toBe(true);
    expect(textractCanRead("d.docx")).toBe(false);
  });
  it("parses stored JSON and ignores junk", () => {
    expect(parseDocCheck('{"status":"Clear"}')).toEqual({ status: "Clear" });
    expect(parseDocCheck("not json")).toBeUndefined();
  });
});
