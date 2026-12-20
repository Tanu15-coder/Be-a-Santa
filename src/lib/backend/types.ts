import type { Entry, EntryKind, FundState, ItemKeyword, Ngo, NgoStatus, Role } from "../../types/models";

export type SignUpRole = Exclude<Role, "Admin">;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface SignUpInput {
  role: SignUpRole;
  isOrg: boolean;
  name: string;
  email: string;
  password: string;
  orgName?: string;
  orgType?: string;
}

/** The profile fields an NGO fills in. Status and counters belong to the admin and the server. */
export type NgoInput = Omit<Ngo, "id" | "owner" | "status" | "demandsCompleted" | "demandsTotal">;

export interface EntryInput {
  kind: EntryKind;
  item: string;
  itemKeyword: ItemKeyword;
  quantity: number;
  unitPricePaise: number;
  mrpPaise: number;
  priceLink: string;
  beneficiaryFirstName?: string;
  ageGroup?: string;
  story?: string;
  mediaKey?: string;
}

export type UploadFolder = "ngo-docs" | "wish-media" | "proof";

export interface PayoutLine {
  entryId: string;
  item: string;
  ngoName: string;
  amountPaise: number;
}

export interface PayoutResult {
  /** False when today's payout had already run and it wasn't forced. */
  ran: boolean;
  funded: PayoutLine[];
  skipped: PayoutLine[];
}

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
  reviewProof(entryId: string, approve: boolean): Promise<Entry>;

  getFundState(): Promise<FundState>;
  /** Pass null to go back to the real date. */
  setDemoDate(day: string | null): Promise<FundState>;
  /** Runs once a day unless forced. */
  runSantaFundPayout(force: boolean): Promise<PayoutResult>;
}
