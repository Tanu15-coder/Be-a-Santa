import type { Entry, EntryKind, Ngo } from "../types/models";
import { formatPaise } from "./money";

// The server checks all of these again in createEntry and submitProof.
export const MAX_OPEN_DEMANDS = 3;
export const MAX_DEMAND_PAISE = 50_000_00;
export const MAX_WISH_PAISE = 5_000_00;

const MB = 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4"];

export type FileRule = "document" | "bill" | "photo" | "media";

const FILE_RULES: Record<FileRule, { types: string[]; hint: string }> = {
  document: { types: [...PHOTO_TYPES, "application/pdf"], hint: "JPG, PNG, WebP or PDF, up to 4 MB" },
  bill: { types: [...PHOTO_TYPES, "application/pdf"], hint: "JPG, PNG, WebP or PDF, up to 4 MB" },
  photo: { types: PHOTO_TYPES, hint: "JPG, PNG or WebP, up to 4 MB" },
  media: { types: [...PHOTO_TYPES, ...VIDEO_TYPES], hint: "Photo up to 4 MB, or MP4 video up to 30 MB" },
};

export const fileAccept = (rule: FileRule) => FILE_RULES[rule].types.join(",");
export const fileHint = (rule: FileRule) => FILE_RULES[rule].hint;

export function checkFile(file: Pick<File, "name" | "size" | "type">, rule: FileRule): string | null {
  if (!FILE_RULES[rule].types.includes(file.type)) {
    return `${file.name} can't be used here. Choose a ${FILE_RULES[rule].hint}.`;
  }
  const limit = VIDEO_TYPES.includes(file.type) ? 30 : 4;
  if (file.size > limit * MB) {
    return `${file.name} is ${(file.size / MB).toFixed(1)} MB. The limit is ${limit} MB.`;
  }
  return null;
}

/** A demand uses one of the three slots until it is fully funded. */
export function countOpenDemands(entries: Entry[]): number {
  return entries.filter((e) => e.kind === "Demand" && (e.status === "Open" || e.status === "PartlyFunded")).length;
}

/** Why this NGO can't post right now, or null if it can. */
export function postingBlock(ngo: Ngo, entries: Entry[], kind: EntryKind): string | null {
  if (ngo.status === "Pending") return "You can post once an admin approves your registration.";
  if (ngo.status === "Suspended") return "Posting is paused because your account is suspended.";
  if (ngo.proofOverdue) return "Posting is paused until an admin clears your overdue proof.";
  if (kind === "Demand" && countOpenDemands(entries) >= MAX_OPEN_DEMANDS) {
    return `You already have ${MAX_OPEN_DEMANDS} open demands. You can post another when one is fully funded.`;
  }
  return null;
}

export function amountProblem(kind: EntryKind, amountPaise: number): string | null {
  const cap = kind === "Demand" ? MAX_DEMAND_PAISE : MAX_WISH_PAISE;
  if (amountPaise <= cap) return null;
  return `This comes to ${formatPaise(amountPaise)}. A ${kind.toLowerCase()} can ask for at most ${formatPaise(cap)}.`;
}

export function isWebLink(text: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(text).protocol);
  } catch {
    return false;
  }
}
