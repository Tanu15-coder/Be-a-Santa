import { BENEFICIARY_GROUPS, type Entry, type EntryKind, type Ngo } from "../types/models";
import { formatRupees } from "./money";

// The server checks all of these again in createEntry and submitProof.
export const MAX_OPEN_DEMANDS = 3;
export const MAX_DEMAND_PAISE = 50_000_00;
export const MAX_WISH_PAISE = 5_000_00;

const MB = 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4"];

export type FileRule = "document" | "photo" | "video" | "media" | "proof";

const FILE_RULES: Record<FileRule, { types: string[]; hint: string }> = {
  document: { types: [...PHOTO_TYPES, "application/pdf"], hint: "JPG, PNG, WebP or PDF, up to 4 MB" },
  photo: { types: PHOTO_TYPES, hint: "JPG, PNG or WebP, up to 4 MB" },
  video: { types: VIDEO_TYPES, hint: "MP4 video, up to 30 MB" },
  media: { types: [...PHOTO_TYPES, ...VIDEO_TYPES], hint: "Photo up to 4 MB, or MP4 video up to 30 MB" },
  // Rekognition reads only JPG and PNG.
  proof: { types: ["image/jpeg", "image/png", ...VIDEO_TYPES], hint: "JPG or PNG photo up to 4 MB, or MP4 video up to 30 MB" },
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
  if (ngo.status === "Rejected") return "You can't post because your registration was not approved.";
  if (ngo.status === "Suspended") return "Posting is paused because your account is suspended.";
  // A new registration has no status until an admin sets one, so anything not Approved counts as Pending.
  if (ngo.status !== "Approved") return "You can post once an admin approves your registration.";
  if (kind === "Demand" && countOpenDemands(entries) >= MAX_OPEN_DEMANDS) {
    return `You already have ${MAX_OPEN_DEMANDS} open demands. You can post another when one is fully funded.`;
  }
  return null;
}

export function amountProblem(kind: EntryKind, amountPaise: number): string | null {
  const cap = kind === "Demand" ? MAX_DEMAND_PAISE : MAX_WISH_PAISE;
  if (amountPaise <= cap) return null;
  return `This comes to ${formatRupees(amountPaise)}. A ${kind.toLowerCase()} can ask for at most ${formatRupees(cap)}.`;
}

const isPhotoKey = (key?: string) => !!key && !/\.mp4$/i.test(key);

/** Every post shows the product and proves its price: a link and price screenshot, or a bill when there is no link. */
export function productProblem(p: { mediaKey?: string; priceLink?: string; priceProofKey?: string }): string | null {
  if (!isPhotoKey(p.mediaKey)) return "Add a photo or screenshot of the product.";
  if (p.priceLink && !isWebLink(p.priceLink)) return "Paste the full link to the product, starting with https://";
  if (!isPhotoKey(p.priceProofKey)) {
    return p.priceLink ? "Add a screenshot of the product page that shows the price." : "Add a photo of the bill, or of the shop's written price.";
  }
  return null;
}

/** A wish says who it is for. Their photo and a video are optional. */
export function wishProblem(w: { beneficiaryFirstName?: string; beneficiaryGroup?: string; personKey?: string; videoKey?: string }): string | null {
  if (!w.beneficiaryFirstName?.trim()) return "A wish needs the child's or person's first name.";
  if (!w.beneficiaryGroup || !(BENEFICIARY_GROUPS as readonly string[]).includes(w.beneficiaryGroup)) return "Choose who the wish is for.";
  if (w.personKey && !isPhotoKey(w.personKey)) return "The person's photo must be a picture.";
  if (w.videoKey && !/\.mp4$/i.test(w.videoKey)) return "The video story must be an MP4 file.";
  return null;
}

export function isWebLink(text: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(text).protocol);
  } catch {
    return false;
  }
}
