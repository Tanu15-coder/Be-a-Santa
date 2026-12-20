import type { NgoGift } from "../gifts";
import type { PayoutLine } from "../payout";
import type { BeneficiaryGroup, Entry, EntryKind, EntryStatus, FundState, ItemKeyword, Ngo, NgoStatus, Role } from "../../types/models";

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
export type NgoInput = Omit<Ngo, "id" | "owner" | "status" | "demandsCompleted" | "demandsTotal" | "docCheck">;

export interface EntryInput {
  kind: EntryKind;
  item: string;
  itemKeyword: ItemKeyword;
  quantity: number;
  unitPricePaise: number;
  mrpPaise: number;
  priceLink?: string;
  priceProofKey?: string;
  beneficiaryFirstName?: string;
  ageGroup?: string;
  beneficiaryGroup?: BeneficiaryGroup;
  story?: string;
  mediaKey?: string;
  personKey?: string;
  videoKey?: string;
}

export type UploadFolder = "ngo-docs" | "wish-media" | "bills" | "proof";

export type { PayoutLine } from "../payout";

export interface PayoutResult {
  /** False when today's payout had already run and it wasn't forced. */
  ran: boolean;
  funded: PayoutLine[];
  skipped: PayoutLine[];
}

// ---------- Donor and public pages ----------
// These mirror the Donation, FundLedger, DonateResult, LeaderboardRow and WishFeedRow shapes in
// amplify/data/resource.ts, so the Amplify version can return what the API gives back.

export type DonationTarget = "Entry" | "SantaFund";

export interface Donation {
  id: string;
  donorId: string;
  donorName?: string;
  target: DonationTarget;
  entryId?: string;
  /** "Science kit, Gulmohar Bal Ashram" or "Santa Fund", written by the donate Lambda. */
  entryLabel?: string;
  amountPaise: number;
  status: "Created" | "Paid" | "Failed";
  createdAt: string;
}

export interface FundLedgerRow {
  id: string;
  type: "In" | "Payout";
  amountPaise: number;
  entryId?: string;
  donationId?: string;
  note?: string;
  /** YYYY-MM-DD, India time. */
  day: string;
}

export interface DonateInput {
  target: DonationTarget;
  /** Required when target is Entry. */
  entryId?: string;
  amountPaise: number;
}

export interface DonateResult {
  donationId: string;
  entryId?: string;
  amountRaisedPaise?: number;
  status?: EntryStatus;
  fundBalancePaise?: number;
}

/** One open demand on the NGO leaderboard, with "why this rank" points out of 50, 30 and 20. */
export interface LeaderboardRow {
  rank: number;
  entryId: string;
  ngoId: string;
  ngoName: string;
  ngoCity: string;
  item: string;
  remainingPaise: number;
  score: number;
  neglect: number;
  affordability: number;
  waiting: number;
}

/** One open wish in feed order. */
export interface WishFeedRow {
  rank: number;
  entryId: string;
  ngoId: string;
  ngoName: string;
  ngoCity: string;
  item: string;
  itemKeyword: ItemKeyword;
  beneficiaryFirstName?: string;
  ageGroup?: string;
  beneficiaryGroup?: BeneficiaryGroup;
  story?: string;
  mediaKey?: string;
  videoKey?: string;
  amountAskedPaise: number;
  amountRaisedPaise: number;
  remainingPaise: number;
  score: number;
  remainingPoints: number;
  waitingPoints: number;
  storyPoints: number;
}

/** A status update written by the notify Lambda from the Entry table's DynamoDB stream. */
export interface AppNotification {
  id: string;
  text: string;
  entryId?: string;
  read: boolean;
  createdAt: string;
}

/**
 * Everything the pages need from the server.
 * amplify.ts talks to AWS; mock.ts stands in with sample data when no backend is deployed.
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
  /** Who gave to the NGO's own entries, newest first. */
  listGiftsToMyNgo(): Promise<NgoGift[]>;
  createEntry(input: EntryInput): Promise<Entry>;
  markOrdered(entryId: string): Promise<Entry>;
  submitProof(entryId: string, proofKey: string): Promise<Entry>;

  listNgos(): Promise<Ngo[]>;
  listEntries(): Promise<Entry[]>;
  setNgoStatus(ngoId: string, status: NgoStatus): Promise<Ngo>;
  /** Runs Textract on the NGO's documents and stores the flags on the NGO. Admin, or the NGO itself. */
  checkNgoDocuments(ngoId: string): Promise<Ngo>;
  reviewProof(entryId: string, approve: boolean): Promise<Entry>;

  getFundState(): Promise<FundState>;
  /** Pass null to go back to the real date. */
  setDemoDate(day: string | null): Promise<FundState>;
  /** Runs once a day unless forced. */
  runSantaFundPayout(force: boolean): Promise<PayoutResult>;

  // Public pages: anyone can call these, logged in or not. Only Approved NGOs and their entries.
  listApprovedNgos(): Promise<Ngo[]>;
  getNgo(id: string): Promise<Ngo | null>;
  /** Every entry of an Approved NGO, any status except Cancelled. */
  listPublicEntries(): Promise<Entry[]>;
  getEntry(id: string): Promise<Entry | null>;
  /** The getWishFeed query: open wishes, best first. */
  getWishFeed(): Promise<WishFeedRow[]>;
  /** The getNgoLeaderboard query. */
  getNgoLeaderboard(): Promise<LeaderboardRow[]>;
  /** Santa Fund gifts in and payouts out, newest first. */
  listFundLedger(): Promise<FundLedgerRow[]>;

  // Donor only.
  /** The donate mutation. A test payment: no money moves. */
  donate(input: DonateInput): Promise<DonateResult>;
  /** The logged-in donor's gifts, newest first. */
  listMyDonations(): Promise<Donation[]>;

  // Logged-in donors and NGOs.
  /** The logged-in user's notifications, newest first. */
  listMyNotifications(): Promise<AppNotification[]>;
}
