// Shapes from docs/tech.md ("Data model"). Once amplify/data/resource.ts is merged,
// the generated Schema types are the source of truth and these must match them.
// All money is in whole paise (₹1 = 100).

export type Role = "Donor" | "OrgDonor" | "NGO" | "Admin";

export type NgoType = "Orphanage" | "OldAgeHome" | "Shelter" | "General";
export type NgoStatus = "Pending" | "Approved" | "Suspended";

export interface BeneficiaryCounts {
  children: number;
  adults: number;
  elderly: number;
}

export interface Ngo {
  id: string;
  ownerId: string;
  name: string;
  type: NgoType;
  city: string;
  address: string;
  description: string;
  beneficiaryCounts: BeneficiaryCounts;
  has80G: boolean;
  docKeys: string[];
  introMediaKeys: string[];
  status: NgoStatus;
  proofOverdue: boolean;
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
export const ITEM_TYPES = [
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
export type ItemType = (typeof ITEM_TYPES)[number];

export type ProofCheck = "Match" | "Mismatch" | "Manual";

export interface Entry {
  id: string;
  ngoId: string;
  kind: EntryKind;
  item: string;
  itemType: ItemType;
  quantity: number;
  unitPricePaise: number;
  amountAskedPaise: number;
  amountRaisedPaise: number;
  priceLink?: string;
  mrpPaise: number;
  billKey?: string;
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
  proofKey?: string;
  proofLabels?: string[];
  proofCheck?: ProofCheck;
}

export interface FundState {
  balancePaise: number;
  lastPayoutDate?: string;
  simulatedToday?: string;
}
