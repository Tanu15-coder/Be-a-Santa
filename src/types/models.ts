import type { DocCheck } from "../lib/docCheck";
// Shapes from the Build Spec ("Data schema"). Once amplify/data/resource.ts is merged,
// the generated Schema types are the source of truth and these must match them.
// All money is in whole paise (₹1 = 100).

export type Role = "Donor" | "NGO" | "Admin";

export type NgoType = "Orphanage" | "OldAgeHome" | "SpeciallyAbled" | "Shelter" | "General";

/** Who a wish is for. The wish feed filters on it. */
export const BENEFICIARY_GROUPS = ["Children", "Elderly", "SpeciallyAbled", "Homeless", "Other"] as const;
export type BeneficiaryGroup = (typeof BENEFICIARY_GROUPS)[number];
export type NgoStatus = "Pending" | "Approved" | "Rejected" | "Suspended";

export interface Ngo {
  id: string;
  /** The Cognito user who registered it. */
  owner: string;
  name: string;
  type: NgoType;
  city: string;
  address: string;
  regNumber: string;
  /** NGO Darpan unique ID, e.g. RJ/2017/0123456. */
  darpanId?: string;
  /** The organization's PAN. */
  pan?: string;
  contactPhone: string;
  has80G: boolean;
  childrenCount: number;
  elderlyCount: number;
  otherCount: number;
  about: string;
  docKeys: string[];
  introMediaKeys: string[];
  status: NgoStatus;
  demandsCompleted: number;
  demandsTotal: number;
  /** What Textract found in docKeys, compared with the typed details. Written only by the Lambda. */
  docCheck?: DocCheck;
}

export type EntryKind = "Demand" | "Wish";
export type EntryStatus =
  | "Open"
  | "PartlyFunded"
  | "Funded"
  | "Ordered"
  | "Delivered"
  | "Closed"
  | "Flagged"
  | "Cancelled";

/** The fixed list Rekognition labels are compared with. */
export const ITEM_KEYWORDS = [
  "Blanket",
  "Jacket",
  "Sweater",
  "Shoes",
  "Book",
  "Toy",
  "Food",
  "Bag",
  "Other",
] as const;
export type ItemKeyword = (typeof ITEM_KEYWORDS)[number];

export type ProofCheck = "Match" | "Mismatch" | "Manual";

export interface Entry {
  id: string;
  ngoId: string;
  ngoName: string;
  ngoCity: string;
  kind: EntryKind;
  item: string;
  itemKeyword: ItemKeyword;
  quantity: number;
  unitPricePaise: number;
  amountAskedPaise: number;
  amountRaisedPaise: number;
  /** Missing when the item is bought in a shop. Then priceProofKey is the bill. */
  priceLink?: string;
  /** The price screenshot of an online item, or the bill of a shop item. Posts from before December 20 have none. */
  priceProofKey?: string;
  mrpPaise: number;
  beneficiaryFirstName?: string;
  ageGroup?: string;
  beneficiaryGroup?: BeneficiaryGroup;
  story?: string;
  /** The product's photo or screenshot. Every new post has one. */
  mediaKey?: string;
  /** An optional photo of the person a wish is for. */
  personKey?: string;
  /** An optional video story. */
  videoKey?: string;
  status: EntryStatus;
  /** Dates are ISO strings; day-only fields are YYYY-MM-DD. */
  createdAt: string;
  fundedAt?: string;
  orderBy?: string;
  proofDue?: string;
  orderedAt?: string;
  proofKey?: string;
  proofLabels?: string[];
  proofCheck?: ProofCheck;
  deliveredAt?: string;
}

export interface FundState {
  balancePaise: number;
  lastPayoutDay?: string;
  simulatedToday?: string;
}
