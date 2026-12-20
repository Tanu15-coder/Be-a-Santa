import * as auth from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { getUrl, uploadData } from "aws-amplify/storage";
import type { Schema } from "../../../amplify/data/resource";
import type { Entry, Ngo } from "../../types/models";
import { roleFromGroups, toDonation, toEntry, toFundState, toLedgerRow, toNgo, withoutNulls } from "./convert";
import type { Backend, SessionUser, SignUpInput } from "./types";

// The real backend: Cognito for login, AppSync for data and S3 for files.
// Money and entry status change only through the santa-api operations called here.

const client = generateClient<Schema>();

interface Reply<T> {
  data: T;
  errors?: { message: string }[];
}

/** Returns the data, or throws the server's message so the page can show it. */
async function ask<T>(request: Promise<Reply<T>>): Promise<NonNullable<T>> {
  const data = await askOptional(request);
  if (data == null) throw new Error("The server sent nothing back. Try again.");
  return data;
}

async function askOptional<T>(request: Promise<Reply<T>>): Promise<T> {
  const { data, errors } = await request;
  if (errors?.length) throw new Error(errors[0].message);
  return data;
}

type Page = { limit: number; nextToken?: string | null };

async function everyPage<T>(fetchPage: (page: Page) => Promise<Reply<T[]> & { nextToken?: string | null }>): Promise<T[]> {
  const rows: T[] = [];
  let nextToken: string | null | undefined;
  do {
    const reply = await fetchPage({ limit: 500, nextToken });
    if (reply.errors?.length) throw new Error(reply.errors[0].message);
    rows.push(...reply.data);
    nextToken = reply.nextToken;
  } while (nextToken);
  return rows;
}

/** Textract takes a few seconds, so registering doesn't wait for it. The admin can run it again. */
function checkInBackground(ngoId: string) {
  void askOptional(client.mutations.checkNgoDocuments({ ngoId })).catch((e) => console.warn("Document check failed", e));
}

const errorName = (e: unknown) => (e instanceof Error ? e.name : "");

// ---------- Login ----------

async function readSession(): Promise<SessionUser | null> {
  const { tokens } = await auth.fetchAuthSession();
  if (!tokens) return null;
  const role = roleFromGroups(tokens.accessToken.payload["cognito:groups"]);
  if (!role) throw new Error("Your account isn't ready yet. Log in again in a minute.");
  const { sub, email, name } = await auth.fetchUserAttributes();
  return { id: sub!, email: email!, name: name || email!, role };
}

// The organization fields have no place in Cognito, so they wait in this browser until the first login.
const orgKey = (email: string) => `be-a-santa-org:${email.toLowerCase()}`;
type OrgDetails = Pick<SignUpInput, "isOrg" | "orgName" | "orgType">;

async function ensureProfile(user: SessionUser) {
  const existing = await askOptional(client.models.UserProfile.get({ id: user.id }));
  if (!existing) {
    const org = JSON.parse(localStorage.getItem(orgKey(user.email)) ?? "{}") as Partial<OrgDetails>;
    await ask(client.models.UserProfile.create({ id: user.id, displayName: user.name, email: user.email, role: user.role, ...org }));
  }
  localStorage.removeItem(orgKey(user.email));
}

// ---------- The logged-in NGO ----------

/** Set after registering, because the owner index can take a moment to include a new NGO. */
let registered: { owner: string; ngoId: string } | null = null;

/** How the server names the logged-in user in owner fields. */
async function myOwnerId() {
  const { userId, username } = await auth.getCurrentUser();
  return `${userId}::${username}`;
}

async function findMyNgo() {
  const owner = await myOwnerId();
  if (registered?.owner === owner) return askOptional(client.models.Ngo.get({ id: registered.ngoId }));
  const [ngo] = await askOptional(client.models.Ngo.listNgoByOwner({ owner }));
  return ngo ?? null;
}

// ---------- Public pages ----------

/** Visitors who aren't logged in read public data with the API key. */
async function asVisitor(): Promise<{ authMode: "userPool" | "apiKey" }> {
  const { tokens } = await auth.fetchAuthSession();
  return { authMode: tokens ? "userPool" : "apiKey" };
}

/** What visitors and donors may read: everything except pan and docCheck, which the API refuses them. */
const PUBLIC_NGO_FIELDS = [
  "id", "owner", "name", "type", "city", "address", "regNumber", "darpanId", "contactPhone", "has80G", "childrenCount",
  "elderlyCount", "otherCount", "about", "docKeys", "introMediaKeys", "status", "demandsCompleted", "demandsTotal",
] as const;

async function approvedNgos(): Promise<Ngo[]> {
  const mode = await asVisitor();
  const rows = await everyPage((page) => client.models.Ngo.listNgoByStatus({ status: "Approved" }, { ...page, ...mode, selectionSet: PUBLIC_NGO_FIELDS }));
  return rows.map(toNgo);
}

async function approvedNgo(id: string): Promise<Ngo | null> {
  const row = await askOptional(client.models.Ngo.get({ id }, { ...(await asVisitor()), selectionSet: PUBLIC_NGO_FIELDS }));
  const ngo = row && toNgo(row);
  return ngo?.status === "Approved" ? ngo : null;
}

const isPublic = (entry: Entry) => entry.status !== "Cancelled";

// ---------- Files ----------

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "application/pdf": "pdf",
};

export const amplifyBackend: Backend = {
  getSession: readSession,

  async signUp({ role, name, email, password, isOrg, orgName, orgType }) {
    try {
      await auth.signUp({ username: email, password, options: { userAttributes: { email, name, "custom:role": role } } });
    } catch (e) {
      if (errorName(e) !== "UsernameExistsException") throw e;
      // Someone who never entered their code gets a new one. Cognito refuses this for a confirmed account.
      try {
        await auth.resendSignUpCode({ username: email });
      } catch {
        throw new Error("An account with this email already exists. Log in instead.");
      }
    }
    if (isOrg) localStorage.setItem(orgKey(email), JSON.stringify({ isOrg, orgName, orgType } satisfies OrgDetails));
  },

  async confirmSignUp(email, code) {
    await auth.confirmSignUp({ username: email, confirmationCode: code });
  },

  async signIn(email, password) {
    const attempt = () => auth.signIn({ username: email, password });
    const result = await attempt().catch(async (e: unknown) => {
      if (errorName(e) !== "UserAlreadyAuthenticatedException") throw e;
      await auth.signOut();
      return attempt();
    });
    if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
      throw new Error("Confirm your email first. Sign up again with this email to get a new code.");
    }
    if (!result.isSignedIn) throw new Error("This account needs an extra step that this site doesn't support. Ask an admin for help.");
    registered = null;
    const user = await readSession();
    if (!user) throw new Error("Couldn't log you in. Try again.");
    // Nothing on these pages needs the profile, so a failure here shouldn't stop the login. The next login tries again.
    await ensureProfile(user).catch((e: unknown) => console.error("Couldn't save the user profile", e));
    return user;
  },

  async signOut() {
    registered = null;
    await auth.signOut();
  },

  async upload(file, folder) {
    // The original name is dropped: it can hold personal details, and most folders are public.
    const name = `${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
    const { path } = await uploadData({
      path: ({ identityId }) => (folder === "ngo-docs" ? `${folder}/${identityId}/${name}` : `${folder}/${name}`),
      data: file,
      options: { contentType: file.type },
    }).result;
    return path;
  },

  async fileUrl(key) {
    try {
      return (await getUrl({ path: key, options: { validateObjectExistence: true } })).url.toString();
    } catch {
      return null;
    }
  },

  async getMyNgo() {
    const ngo = await findMyNgo();
    return ngo && toNgo(ngo);
  },

  async registerNgo(input) {
    if (await findMyNgo()) throw new Error("You have already registered an organization.");
    const ngo = await ask(client.models.Ngo.create(input));
    registered = { owner: await myOwnerId(), ngoId: ngo.id };
    checkInBackground(ngo.id);
    return toNgo(ngo);
  },

  async updateMyNgo(input) {
    const ngo = await findMyNgo();
    if (!ngo) throw new Error("Register your organization first.");
    const saved = toNgo(await ask(client.models.Ngo.update({ id: ngo.id, ...input })));
    checkInBackground(ngo.id);
    return saved;
  },

  async listMyEntries() {
    const ngo = await findMyNgo();
    if (!ngo) return [];
    return (await everyPage((page) => client.models.Entry.listEntryByNgoId({ ngoId: ngo.id }, page))).map(toEntry);
  },

  listGiftsToMyNgo: async () => (await ask(client.queries.getMyNgoGifts())).map(withoutNulls),

  createEntry: async (input) => toEntry(await ask(client.mutations.createEntry(input))),
  markOrdered: async (entryId) => toEntry(await ask(client.mutations.markOrdered({ entryId }))),
  submitProof: async (entryId, proofKey) => toEntry(await ask(client.mutations.submitProof({ entryId, proofKey }))),

  listNgos: async () => (await everyPage((page) => client.models.Ngo.list(page))).map(toNgo),
  listEntries: async () => (await everyPage((page) => client.models.Entry.list(page))).map(toEntry),
  setNgoStatus: async (id, status) => toNgo(await ask(client.models.Ngo.update({ id, status }))),
  reviewProof: async (entryId, approve) => toEntry(await ask(client.mutations.reviewProof({ entryId, approve }))),
  async checkNgoDocuments(ngoId) {
    await ask(client.mutations.checkNgoDocuments({ ngoId }));
    return toNgo(await ask(client.models.Ngo.get({ id: ngoId })));
  },

  getFundState: async () => toFundState(await askOptional(client.models.FundState.get({ id: "main" }, await asVisitor()))),
  setDemoDate: async (date) => toFundState(await ask(client.mutations.setDemoDate({ date }))),
  runSantaFundPayout: (force) => ask(client.mutations.runSantaFundPayout({ force })),

  listApprovedNgos: approvedNgos,
  getNgo: approvedNgo,

  async listPublicEntries() {
    const mode = await asVisitor();
    const [ngos, rows] = await Promise.all([
      approvedNgos(),
      everyPage((page) => client.models.Entry.list({ ...page, ...mode })),
    ]);
    const approved = new Set(ngos.map((n) => n.id));
    return rows.map(toEntry).filter((e) => isPublic(e) && approved.has(e.ngoId));
  },

  async getEntry(id) {
    const row = await askOptional(client.models.Entry.get({ id }, await asVisitor()));
    const entry = row && toEntry(row);
    return entry && isPublic(entry) && (await approvedNgo(entry.ngoId)) ? entry : null;
  },

  getWishFeed: async () => (await ask(client.queries.getWishFeed({}, await asVisitor()))).map(withoutNulls),
  getNgoLeaderboard: async () => ask(client.queries.getNgoLeaderboard(await asVisitor())),

  async listFundLedger() {
    const mode = await asVisitor();
    const rows = await everyPage((page) => client.models.FundLedger.list({ ...page, ...mode }));
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toLedgerRow);
  },

  donate: async (input) => withoutNulls(await ask(client.mutations.donate(input))),

  async listMyDonations() {
    const donorId = await myOwnerId();
    const rows = await everyPage((page) => client.models.Donation.listDonationByDonorId({ donorId }, page));
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toDonation);
  },

  async listMyNotifications() {
    const userId = await myOwnerId();
    const rows = await everyPage((page) => client.models.Notification.listNotificationByUserId({ userId }, page));
    return rows
      .map((n) => ({ id: n.id, text: n.text, entryId: n.entryId ?? undefined, read: n.read ?? false, createdAt: n.createdAt }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
};
