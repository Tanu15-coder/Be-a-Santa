import type { Entry, FundState, Ngo } from "../../types/models";
import { addDays, todayIST } from "../dates";
import { checkDocumentText } from "../docCheck";
import { applyDonation, donationProblem } from "../funding";
import { giftsToEntries } from "../gifts";
import { buildNotifications, notifiableChange } from "../notify";
import { payoutDue, planPayout } from "../payout";
import { amountProblem, postingBlock, productProblem, wishProblem } from "../rules";
import { rankDemands, rankWishes } from "../scores";
import { buildSeed } from "../seed";
import type { AppNotification, Backend, Donation, FundLedgerRow, PayoutResult, SessionUser } from "./types";

// Runs the pages on sample data in this browser. The payout and proof steps are
// simplified stand-ins for the Lambdas described in the Build Spec, not a second implementation.

interface State {
  session: SessionUser | null;
  pending: SessionUser[];
  users: SessionUser[];
  ngos: Ngo[];
  entries: Entry[];
  fund: FundState;
  donations: Donation[];
  ledger: FundLedgerRow[];
}

const STORE = "be-a-santa-mock-v3";

/** The shared seed (src/lib/seed.ts), with Meera owning Gulmohar, a proof for the admin to review, and Priya's past gifts. */
function initialState(): State {
  const today = todayIST();
  const seed = buildSeed(today);
  const ngos = seed.ngos.map((n) =>
    n.id === "ngo-gulmohar" ? { ...n, owner: "user-ngo" } : n.id === "ngo-ujala" ? { ...n, demandsTotal: 1 } : n,
  );
  const entries: Entry[] = [
    ...seed.entries,
    {
      id: "seed-entry-flagged", ngoId: "ngo-ujala", ngoName: "Ujala Seva Samiti", ngoCity: "Karauli", kind: "Demand",
      item: "Hot meal tiffins", itemKeyword: "Food", quantity: 40, unitPricePaise: 150_00, amountAskedPaise: 6_000_00,
      amountRaisedPaise: 6_000_00, mrpPaise: 180_00, priceLink: "https://example.com/hot-meal-tiffins", status: "Flagged",
      createdAt: `${addDays(today, -18)}T04:30:00.000Z`, fundedAt: addDays(today, -12), orderBy: addDays(today, -9),
      orderedAt: addDays(today, -10), proofDue: addDays(today, 3), proofKey: "proof/seed-mismatch.jpg",
      proofLabels: ["Chair", "Furniture", "Room"], proofCheck: "Mismatch",
    },
  ];
  const donor = { donorId: "user-donor", donorName: "Priya", status: "Paid" as const };
  const gift = (name: string, amountPaise: number, daysAgo: number): Donation => {
    const e = entries.find((x) => x.beneficiaryFirstName === name)!;
    return {
      ...donor, id: `seed-gift-${name.toLowerCase()}`, target: "Entry", entryId: e.id, entryLabel: `${e.item}, ${e.ngoName}`,
      amountPaise, createdAt: `${addDays(today, -daysAgo)}T06:00:00.000Z`,
    };
  };
  const donations: Donation[] = [
    { ...donor, id: "seed-gift-fund", target: "SantaFund", entryLabel: "Santa Fund", amountPaise: 3_000_00, createdAt: `${addDays(today, -1)}T06:00:00.000Z` },
    gift("Pooja", 700_00, 1),
    gift("Riya", 600_00, 2),
    gift("Neha", 800_00, 15),
  ];
  const ledger: FundLedgerRow[] = seed.ledger.map((row, i) => ({
    id: `seed-ledger-${i + 1}`,
    ...row,
    note: row.amountPaise === 3_000_00 ? "Gift from Priya" : row.note,
    donationId: row.amountPaise === 3_000_00 ? "seed-gift-fund" : undefined,
  }));
  return {
    session: null,
    pending: [],
    users: [
      { id: "user-ngo", name: "Meera", email: "ngo@example.com", role: "NGO" },
      { id: "user-admin", name: "Admin", email: "admin@example.com", role: "Admin" },
      { id: "user-donor", name: "Priya", email: "donor@example.com", role: "Donor" },
    ],
    ngos,
    entries,
    fund: seed.fund,
    donations,
    ledger,
  };
}

function load(): State {
  try {
    const saved = localStorage.getItem(STORE);
    if (saved) return JSON.parse(saved) as State;
  } catch {
    // Unreadable or blocked storage: start from the sample data.
  }
  return initialState();
}

const state = load();
const files = new Map<string, string>();

/** Saves, waits a moment like a network call would, and returns a copy so pages can't edit the store. */
async function done<T>(value: T): Promise<T> {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the sample data still works until the page reloads.
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
  return structuredClone(value);
}

const today = () => state.fund.simulatedToday ?? todayIST();

const AS_ROLE = { NGO: "an NGO", Admin: "an admin", Donor: "a donor" } as const;

function need(role: SessionUser["role"]): SessionUser {
  if (state.session?.role !== role) throw new Error(`Log in as ${AS_ROLE[role]} to do this.`);
  return state.session;
}

const myNgo = () => state.ngos.find((n) => n.owner === need("NGO").id) ?? null;

function findNgo(id: string): Ngo {
  const ngo = state.ngos.find((n) => n.id === id);
  if (!ngo) throw new Error("That organization no longer exists.");
  return ngo;
}

function findEntry(id: string): Entry {
  const entry = state.entries.find((e) => e.id === id);
  if (!entry) throw new Error("That entry no longer exists.");
  return entry;
}

function findMyEntry(id: string): Entry {
  const entry = findEntry(id);
  if (entry.ngoId !== myNgo()?.id) throw new Error("This entry belongs to another organization.");
  return entry;
}

function deliver(entry: Entry) {
  entry.status = "Delivered";
  entry.deliveredAt = today();
  if (entry.kind === "Demand") findNgo(entry.ngoId).demandsCompleted += 1;
}

export const mockBackend: Backend = {
  getSession: () => done(state.session),

  async signUp({ role, name, email }) {
    const same = (u: SessionUser) => u.email === email.toLowerCase();
    if (state.users.some(same)) throw new Error("An account with this email already exists. Log in instead.");
    state.pending = state.pending.filter((u) => !same(u));
    state.pending.push({ id: crypto.randomUUID(), role, name, email: email.toLowerCase() });
    await done(null);
  },

  async confirmSignUp(email, code) {
    if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit code.");
    const user = state.pending.find((u) => u.email === email.toLowerCase());
    if (!user) throw new Error("Sign up again to get a new code.");
    state.pending = state.pending.filter((u) => u !== user);
    state.users.push(user);
    await done(null);
  },

  async signIn(email) {
    const user = state.users.find((u) => u.email === email.toLowerCase());
    if (!user) throw new Error("Email or password is incorrect.");
    state.session = user;
    return done(user);
  },

  async signOut() {
    state.session = null;
    await done(null);
  },

  async upload(file, folder) {
    const key = `${folder}/${crypto.randomUUID()}-${file.name}`;
    files.set(key, URL.createObjectURL(file));
    return done(key);
  },
  fileUrl: async (key) => files.get(key) ?? samplePicture(key),

  getMyNgo: async () => done(myNgo()),

  async registerNgo(input) {
    const user = need("NGO");
    if (myNgo()) throw new Error("You have already registered an organization.");
    const ngo: Ngo = {
      ...input, id: crypto.randomUUID(), owner: user.id, status: "Pending",
      demandsCompleted: 0, demandsTotal: 0,
    };
    state.ngos.push(ngo);
    return done(ngo);
  },

  async updateMyNgo(input) {
    const ngo = myNgo();
    if (!ngo) throw new Error("Register your organization first.");
    return done(Object.assign(ngo, input));
  },

  async listMyEntries() {
    const ngo = myNgo();
    return done(state.entries.filter((e) => e.ngoId === ngo?.id));
  },

  async listGiftsToMyNgo() {
    const ngo = myNgo();
    return done(giftsToEntries(state.entries.filter((e) => e.ngoId === ngo?.id).map((e) => e.id), state.donations, state.ledger));
  },

  async createEntry(input) {
    const ngo = myNgo();
    if (!ngo) throw new Error("Register your organization first.");
    const amount = input.quantity * input.unitPricePaise;
    const problem =
      postingBlock(ngo, state.entries.filter((e) => e.ngoId === ngo.id), input.kind) ??
      amountProblem(input.kind, amount) ??
      productProblem(input) ??
      (input.kind === "Wish" ? wishProblem(input) : null) ??
      (input.unitPricePaise > input.mrpPaise ? `The price for one can't be more than the ${input.priceLink ? "MRP" : "shop price"}.` : null);
    if (problem) throw new Error(problem);
    const entry: Entry = {
      ...input, id: crypto.randomUUID(), ngoId: ngo.id, ngoName: ngo.name, ngoCity: ngo.city, amountAskedPaise: amount,
      amountRaisedPaise: 0, status: "Open", createdAt: today(),
    };
    state.entries.unshift(entry);
    if (entry.kind === "Demand") ngo.demandsTotal += 1;
    return done(entry);
  },

  async markOrdered(entryId) {
    const entry = findMyEntry(entryId);
    if (entry.status !== "Funded") throw new Error("Only a fully funded entry can be marked as ordered.");
    entry.status = "Ordered";
    entry.orderedAt = today();
    return done(entry);
  },

  async submitProof(entryId, proofKey) {
    const entry = findMyEntry(entryId);
    if (entry.status !== "Ordered" && entry.status !== "Funded") throw new Error("Proof can only be added to a funded entry.");
    entry.proofKey = proofKey;
    if (proofKey.toLowerCase().endsWith(".mp4") || entry.itemKeyword === "Other") {
      entry.proofLabels = [];
      entry.proofCheck = "Manual";
      entry.status = "Flagged";
    } else {
      // Sample data only: a file with "wrong" in its name stands in for a photo that doesn't match.
      const match = !proofKey.toLowerCase().includes("wrong");
      entry.proofLabels = match ? [entry.itemKeyword, "Indoors", "Person"] : ["Chair", "Furniture", "Room"];
      entry.proofCheck = match ? "Match" : "Mismatch";
      if (!match) entry.status = "Flagged";
      if (match) deliver(entry);
    }
    return done(entry);
  },

  async listNgos() {
    need("Admin");
    return done(state.ngos);
  },
  async listEntries() {
    need("Admin");
    return done(state.entries);
  },

  async setNgoStatus(ngoId, status) {
    need("Admin");
    return done(Object.assign(findNgo(ngoId), { status }));
  },

  async checkNgoDocuments(ngoId) {
    const ngo = findNgo(ngoId);
    if (state.session?.role !== "Admin" && ngo.owner !== state.session?.id) throw new Error("You can only check your own NGO's documents.");
    // There is no Textract here: pretend each document shows the name and registration number,
    // so the admin page has something to show. PAN and Darpan ID then come out as not found.
    const text = ngo.docKeys.length ? `${ngo.name}\nRegistration No: ${ngo.regNumber}` : "";
    ngo.docCheck = checkDocumentText(ngo, text, todayIST(), { read: ngo.docKeys.length, failed: 0 });
    return done(ngo);
  },

  async reviewProof(entryId, approve) {
    need("Admin");
    const entry = findEntry(entryId);
    if (entry.status !== "Flagged" || !entry.proofKey) throw new Error("This entry has no proof waiting for review.");
    if (approve) deliver(entry);
    return done(entry);
  },

  getFundState: async () => done(state.fund),

  async setDemoDate(day) {
    need("Admin");
    state.fund.simulatedToday = day ?? undefined;
    return done(state.fund);
  },

  async runSantaFundPayout(force) {
    need("Admin");
    if (!payoutDue(state.fund, today(), force)) return done({ ran: false, funded: [], skipped: [] });
    const plan = planPayout(state.entries, state.ngos, state.fund.balancePaise, today());
    for (const entry of state.entries) Object.assign(entry, plan.updates[entry.id]);
    for (const line of plan.funded) {
      state.ledger.unshift({
        id: crypto.randomUUID(), type: "Payout", amountPaise: line.amountPaise, entryId: line.entryId,
        note: `${line.item}, ${line.ngoName}`, day: today(),
      });
    }
    state.fund.balancePaise = plan.balanceAfterPaise;
    const result: PayoutResult = { ran: true, funded: plan.funded, skipped: plan.skipped };
    state.fund.lastPayoutDay = today();
    return done(result);
  },
  // ---------- Public ----------

  listApprovedNgos: async () => done(state.ngos.filter((n) => n.status === "Approved")),

  getNgo: async (id) => done(state.ngos.find((n) => n.id === id && n.status === "Approved") ?? null),

  listPublicEntries: async () => done(publicEntries()),

  getEntry: async (id) => done(publicEntries().find((e) => e.id === id) ?? null),

  async getWishFeed() {
    const rows = rankWishes(state.entries, today(), state.ngos).map((w) => ({
      rank: w.rank, entryId: w.entry.id, ngoId: w.entry.ngoId, ngoName: w.entry.ngoName, ngoCity: w.entry.ngoCity,
      item: w.entry.item, itemKeyword: w.entry.itemKeyword, beneficiaryFirstName: w.entry.beneficiaryFirstName,
      ageGroup: w.entry.ageGroup, beneficiaryGroup: w.entry.beneficiaryGroup, story: w.entry.story,
      mediaKey: w.entry.mediaKey, videoKey: w.entry.videoKey,
      amountAskedPaise: w.entry.amountAskedPaise, amountRaisedPaise: w.entry.amountRaisedPaise,
      remainingPaise: w.remainingPaise, score: w.score,
      remainingPoints: w.remaining, waitingPoints: w.waiting, storyPoints: w.story,
    }));
    return done(rows);
  },

  async getNgoLeaderboard() {
    const rows = rankDemands(state.entries, state.ngos, today()).map((d) => ({
      rank: d.rank, entryId: d.entry.id, ngoId: d.entry.ngoId, ngoName: d.entry.ngoName, ngoCity: d.entry.ngoCity,
      item: d.entry.item, remainingPaise: d.remainingPaise, score: d.score,
      neglect: d.neglect, affordability: d.affordability, waiting: d.waiting,
    }));
    return done(rows);
  },

  listFundLedger: async () => done([...state.ledger].sort((a, b) => b.day.localeCompare(a.day))),

  // ---------- Donor ----------
  // Stands in for the donate Lambda: same checks (applyDonation) and the same fields written.

  async donate({ target, entryId, amountPaise }) {
    const user = need("Donor");
    const donation: Donation = {
      id: crypto.randomUUID(), donorId: user.id, donorName: user.name, target, amountPaise, status: "Paid",
      createdAt: new Date().toISOString(),
    };
    if (target === "SantaFund") {
      const problem = donationProblem(null, amountPaise);
      if (problem) throw new Error(problem);
      state.fund.balancePaise += amountPaise;
      state.donations.unshift({ ...donation, entryLabel: "Santa Fund" });
      state.ledger.unshift({ id: crypto.randomUUID(), type: "In", amountPaise, donationId: donation.id, note: `Gift from ${user.name}`, day: today() });
      return done({ donationId: donation.id, fundBalancePaise: state.fund.balancePaise });
    }
    if (!entryId) throw new Error("Choose a wish or demand to give to.");
    const entry = findEntry(entryId);
    Object.assign(entry, applyDonation(entry, amountPaise, today()));
    state.donations.unshift({ ...donation, entryId, entryLabel: `${entry.item}, ${entry.ngoName}` });
    return done({ donationId: donation.id, entryId, amountRaisedPaise: entry.amountRaisedPaise, status: entry.status });
  },

  async listMyDonations() {
    const user = need("Donor");
    return done(state.donations.filter((d) => d.donorId === user.id));
  },

  async listMyNotifications() {
    const user = state.session;
    if (!user) throw new Error("Please log in first.");
    return done(mockNotifications(user.id));
  },
};

/**
 * The mock has no stream, so it shows the notification for each entry's current status:
 * the same rows the notify Lambda would have written when the entry got there.
 */
function mockNotifications(userId: string): AppNotification[] {
  const rows: AppNotification[] = [];
  for (const entry of state.entries) {
    const status = notifiableChange(undefined, entry);
    if (!status) continue;
    const owner = state.ngos.find((n) => n.id === entry.ngoId)?.owner;
    const donors = state.donations.filter((d) => d.entryId === entry.id && d.status === "Paid").map((d) => d.donorId);
    const when = entry.deliveredAt ?? entry.orderedAt ?? entry.fundedAt ?? entry.createdAt;
    for (const row of buildNotifications(entry, status, owner, donors)) {
      if (row.userId === userId) rows.push({ id: row.id, text: row.text, entryId: row.entryId, read: false, createdAt: when });
    }
  }
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function publicEntries(): Entry[] {
  const approved = new Set(state.ngos.filter((n) => n.status === "Approved").map((n) => n.id));
  return state.entries.filter((e) => approved.has(e.ngoId) && e.status !== "Cancelled");
}

/** The seed's photos are in public/seed-photos/ under their keys. Other seed pictures, such as certificates, get a drawn stand-in. Videos have none. */
function samplePicture(key: string): string | null {
  if (!key.includes("seed") || !/\.(jpe?g|png|webp)$/i.test(key)) return null;
  if (/^(wish-media|proof)\//.test(key)) return `${import.meta.env.BASE_URL}seed-photos/${key}`;
  const name = (key.split("/").pop() ?? "").replace(/^seed-|\.\w+$/g, "").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
<rect width="640" height="420" fill="#12463a"/><circle cx="520" cy="90" r="60" fill="#f2b134" opacity=".9"/>
<path d="M0 330 Q160 270 320 320 T640 300 V420 H0Z" fill="#e9f1f2"/>
<text x="40" y="190" font-family="sans-serif" font-size="44" font-weight="700" fill="#ffffff">${name}</text>
<text x="40" y="236" font-family="sans-serif" font-size="24" fill="#e9f1f2">Sample photo</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
