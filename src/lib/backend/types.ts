import type { BeneficiaryCounts, Entry, EntryKind, FundState, ItemType, Ngo, NgoStatus, NgoType, Role } from "../../types/models";

export type SignUpRole = Exclude<Role, "Admin">;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface SignUpInput {
  role: SignUpRole;
  name: string;
  email: string;
  password: string;
  orgName?: string;
  orgType?: string;
}

export interface NgoInput {
  name: string;
  type: NgoType;
  city: string;
  address: string;
  description: string;
  beneficiaryCounts: BeneficiaryCounts;
  has80G: boolean;
  docKeys: string[];
  introMediaKeys: string[];
}

export interface EntryInput {
  kind: EntryKind;
  item: string;
  itemType: ItemType;
  quantity: number;
  unitPricePaise: number;
  mrpPaise: number;
  priceLink?: string;
  billKey?: string;
  beneficiaryFirstName?: string;
  ageGroup?: string;
  story?: string;
  mediaKey?: string;
}

export type UploadFolder = "ngo-docs" | "bills" | "wish-media" | "proof";

/**
 * Everything the auth, NGO and admin pages need from the server.
 * mock.ts implements it on sample data; an Amplify version replaces it once the schema is merged.
 * Methods throw an Error whose message can be shown to the user.
 */
export interface Backend {
  getSession(): Promise<SessionUser | null>;
  signUp(input: SignUpInput): Promise<void>;
  confirmSignUp(email: string, code: string): Promise<void>;
  signIn(email: string, password: string): Promise<SessionUser>;
  signOut(): Promise<void>;

  upload(file: File, folder: UploadFolder): Promise<string>;
  /** A URL the browser can open, or null if the file can't be found. */
  fileUrl(key: string): Promise<string | null>;

  getMyNgo(): Promise<Ngo | null>;
  registerNgo(input: NgoInput): Promise<Ngo>;
  updateMyNgo(input: NgoInput): Promise<Ngo>;
  listMyEntries(): Promise<Entry[]>;
  createEntry(input: EntryInput): Promise<Entry>;
  markOrdered(entryId: string): Promise<Entry>;
  submitProof(entryId: string, proofKey: string): Promise<Entry>;

  listNgos(): Promise<Ngo[]>;
  listEntries(): Promise<Entry[]>;
  setNgoStatus(ngoId: string, status: NgoStatus): Promise<Ngo>;
  clearProofOverdue(ngoId: string): Promise<Ngo>;
  reviewProof(entryId: string, approve: boolean): Promise<Entry>;
  rejectEntry(entryId: string): Promise<Entry>;

  getFundState(): Promise<FundState>;
  setDemoDate(day: string): Promise<FundState>;
  /** Each demo job resolves to a one-line summary of what it did. */
  runSantaFundPayout(): Promise<string>;
  checkDeadlines(): Promise<string>;
  runMonthlyClose(): Promise<string>;
}
