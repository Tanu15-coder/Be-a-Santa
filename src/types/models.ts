// Shapes from the Build Spec ("Data schema"). Once amplify/data/resource.ts is merged,
// the generated Schema types are the source of truth and these must match them.
// All money is in whole paise (₹1 = 100).

export type Role = "Donor" | "NGO" | "Admin";

export type NgoType = "Orphanage" | "OldAgeHome" | "Shelter" | "General";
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
  priceLink: string;
  mrpPaise: number;
  beneficiaryFirstName?: string;
  ageGroup?: string;
  story?: string;
  mediaKey?: string;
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
