// Compares what an NGO typed with the text Amazon Textract read from its registration documents.
// Pure, so the Lambda, the sample data and the tests share it. It only flags: an admin decides.

export type DocFieldName = "Name" | "Registration" | "PAN" | "Darpan" | "Validity";
/** NotGiven: the NGO left the box empty, so there is nothing to compare. */
export type DocFieldResult = "Match" | "Mismatch" | "NotFound" | "NotGiven";

export interface DocCheckField {
  field: DocFieldName;
  typed?: string;
  found?: string;
  result: DocFieldResult;
  note?: string;
}

export interface DocCheck {
  /** Clear: everything typed was found. NeedsLook: something differs or is missing. Unreadable: no text came back. */
  status: "Clear" | "NeedsLook" | "Unreadable";
  checkedAt: string;
  docsRead: number;
  docsFailed: number;
  fields: DocCheckField[];
  /** Every date found in the documents, as YYYY-MM-DD. */
  dates: string[];
}

export interface TypedDetails {
  name: string;
  regNumber: string;
  pan?: string;
  darpanId?: string;
}

export const PAN_PATTERN = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
/** NGO Darpan unique IDs look like RJ/2017/0123456. */
export const DARPAN_PATTERN = /\b[A-Z]{2}\s*\/\s*\d{4}\s*\/\s*\d{6,7}\b/g;

const squash = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
const unique = <T,>(list: T[]) => [...new Set(list)];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const pad = (n: number) => String(n).padStart(2, "0");

function isoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Indian documents write dates day first: 05/03/2019, 05-03-2019, 5 March 2019. */
export function findDates(line: string): string[] {
  const out: string[] = [];
  for (const m of line.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/g)) {
    const d = isoDate(Number(m[3]), Number(m[2]), Number(m[1]));
    if (d) out.push(d);
  }
  for (const m of line.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/g)) {
    const month = MONTHS.indexOf(m[2].slice(0, 3).toUpperCase()) + 1;
    const d = month ? isoDate(Number(m[3]), month, Number(m[1])) : null;
    if (d) out.push(d);
  }
  return out;
}

function compareCode(field: "PAN" | "Darpan", typed: string | undefined, found: string[]): DocCheckField {
  const clean = typed?.trim();
  const shown = found.join(", ") || undefined;
  if (!clean) return { field, found: shown, result: "NotGiven" };
  const same = found.find((f) => squash(f) === squash(clean));
  if (same) return { field, typed: clean, found: same, result: "Match" };
  if (found.length) return { field, typed: clean, found: shown, result: "Mismatch", note: "The documents show a different number." };
  return { field, typed: clean, result: "NotFound", note: "Not in the documents." };
}

const NAME_WORDS_IGNORED = new Set(["THE", "AND", "OF", "FOR"]);
const ORG_WORDS = /\b(TRUST|SOCIETY|SAMITI|SANSTHA|SANSTHAN|FOUNDATION|ASHRAM|NGO|SEWA|SEVA|MISSION|ORGANI[SZ]ATION|WELFARE|HOME)\b/i;

function compareName(name: string, lines: string[], text: string): DocCheckField {
  const typed = name.trim();
  if (squash(text).includes(squash(typed))) return { field: "Name", typed, found: typed, result: "Match" };
  const words = typed.toUpperCase().split(/[^A-Z0-9]+/).filter((w) => w.length > 2 && !NAME_WORDS_IGNORED.has(w));
  const textWords = new Set(text.toUpperCase().split(/[^A-Z0-9]+/));
  const share = words.length ? words.filter((w) => textWords.has(w)).length / words.length : 0;
  const candidate = lines.find((l) => ORG_WORDS.test(l) && l.length < 100);
  if (share >= 0.75) return { field: "Name", typed, found: candidate, result: "Match", note: "Most words of the name were found." };
  return candidate
    ? { field: "Name", typed, found: candidate, result: "Mismatch", note: "The name in the documents looks different." }
    : { field: "Name", typed, result: "NotFound", note: "The name isn't in the documents." };
}

const REG_LABEL = /\b(?:REG(?:ISTRATION|ISTERED|N|D)?\.?\s*(?:NO|NUMBER|NUM)\b\.?|REGISTRATION\s+NUMBER)\s*[:\-.]?\s*([A-Z0-9][A-Z0-9/\-.]{2,})/i;

function compareRegistration(regNumber: string, lines: string[], text: string): DocCheckField {
  const typed = regNumber.trim();
  if (typed && squash(text).includes(squash(typed))) return { field: "Registration", typed, found: typed, result: "Match" };
  const labelled = unique(lines.map((l) => REG_LABEL.exec(l)?.[1]).filter((v): v is string => Boolean(v)));
  if (labelled.length) return { field: "Registration", typed, found: labelled.join(", "), result: "Mismatch", note: "The documents show a different number." };
  return { field: "Registration", typed, result: "NotFound", note: "Not in the documents." };
}

const VALID_WORDS = /\b(VALID|UPTO|UP\s+TO|TILL|UNTIL|EXPIR\w*)\b/i;

function compareValidity(lines: string[], today: string): DocCheckField | null {
  const until = lines.flatMap((l, i) => (VALID_WORDS.test(l) ? findDates(`${l} ${lines[i + 1] ?? ""}`) : []));
  if (!until.length) return null;
  const last = until.sort().at(-1)!;
  return last < today
    ? { field: "Validity", found: last, result: "Mismatch", note: `Expired on ${last}.` }
    : { field: "Validity", found: last, result: "Match", note: `Valid until ${last}.` };
}

/** The flags the admin sees next to the NGO's own answers. */
export function checkDocumentText(
  typed: TypedDetails,
  text: string,
  today: string,
  docs: { read: number; failed: number },
  checkedAt = new Date().toISOString(),
): DocCheck {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const upper = text.toUpperCase();
  const base = { checkedAt, docsRead: docs.read, docsFailed: docs.failed };
  if (!lines.length) {
    return { ...base, status: "Unreadable", dates: [], fields: [] };
  }
  const fields = [
    compareName(typed.name, lines, text),
    compareRegistration(typed.regNumber, lines, text),
    compareCode("PAN", typed.pan?.toUpperCase(), unique(upper.match(PAN_PATTERN) ?? [])),
    compareCode("Darpan", typed.darpanId?.toUpperCase(), unique((upper.match(DARPAN_PATTERN) ?? []).map((d) => d.replace(/\s+/g, "")))),
    compareValidity(lines, today),
  ].filter((f): f is DocCheckField => f !== null);
  const clear = fields.every((f) => f.result === "Match" || f.result === "NotGiven");
  return { ...base, status: clear ? "Clear" : "NeedsLook", dates: unique(lines.flatMap(findDates)).sort(), fields };
}

/** Textract reads JPEG, PNG, TIFF and single-page PDF from S3. */
export const textractCanRead = (key: string) => /\.(jpe?g|png|tiff?|pdf)$/i.test(key);

export function parseDocCheck(value: unknown): DocCheck | undefined {
  if (!value) return undefined;
  if (typeof value === "object") return value as DocCheck;
  try {
    return JSON.parse(String(value)) as DocCheck;
  } catch {
    return undefined;
  }
}
