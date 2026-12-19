import { mockEntries, mockFund, mockNgos } from "../../mocks/data";
import type { Entry, FundState, Ngo } from "../../types/models";
import { addDays, daysBetween, todayIST } from "../dates";
import { formatPaise } from "../money";
import { amountProblem, postingBlock } from "../rules";
import type { Backend, SessionUser } from "./types";

// Runs the pages on sample data in this browser. The payout, deadline and proof steps are
// simplified stand-ins for the Lambdas described in docs/tech.md, not a second implementation.

interface State {
  session: SessionUser | null;
  pending: SessionUser[];
  users: SessionUser[];
  ngos: Ngo[];
  entries: Entry[];
  fund: FundState;
}

const STORE = "be-a-santa-mock-v1";

const initial: State = {
  session: null,
  pending: [],
  users: [
    { id: "user-ngo", name: "Meera", email: "ngo@example.com", role: "NGO" },
    { id: "user-admin", name: "Admin", email: "admin@example.com", role: "Admin" },
    { id: "user-donor", name: "Priya", email: "donor@example.com", role: "Donor" },
  ],
  ngos: mockNgos,
  entries: mockEntries,
  fund: mockFund,
};

function load(): State {
  try {
    const saved = localStorage.getItem(STORE);
    if (saved) return JSON.parse(saved) as State;
  } catch {
    // Unreadable or blocked storage: start from the sample data.
  }
  return structuredClone(initial);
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

function need(role: SessionUser["role"]): SessionUser {
  if (state.session?.role !== role) throw new Error(`Log in as ${role === "NGO" ? "an NGO" : "an admin"} to do this.`);
  return state.session;
}

const myNgo = () => state.ngos.find((n) => n.ownerId === need("NGO").id) ?? null;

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
  fileUrl: async (key) => files.get(key) ?? null,

  getMyNgo: async () => done(myNgo()),

  async registerNgo(input) {
    const user = need("NGO");
    if (myNgo()) throw new Error("You have already registered an organization.");
    const ngo: Ngo = {
      ...input, id: crypto.randomUUID(), ownerId: user.id, status: "Pending",
      proofOverdue: false, demandsCompleted: 0, demandsTotal: 0,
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

  async createEntry(input) {
    const ngo = myNgo();
    if (!ngo) throw new Error("Register your organization first.");
    const amount = input.quantity * input.unitPricePaise;
    const problem =
      postingBlock(ngo, state.entries.filter((e) => e.ngoId === ngo.id), input.kind) ?? amountProblem(input.kind, amount);
    if (problem) throw new Error(problem);
    const entry: Entry = {
      ...input, id: crypto.randomUUID(), ngoId: ngo.id, amountAskedPaise: amount,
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
    return done(entry);
  },

  async submitProof(entryId, proofKey) {
    const entry = findMyEntry(entryId);
    if (entry.status !== "Ordered" && entry.status !== "Flagged") throw new Error("Mark this entry as ordered first.");
    entry.proofKey = proofKey;
    if (proofKey.toLowerCase().endsWith(".mp4")) {
      entry.proofLabels = [];
      entry.proofCheck = "Manual";
      entry.status = "Flagged";
    } else {
      // Sample data only: a file with "wrong" in its name stands in for a photo that doesn't match.
      const match = !proofKey.toLowerCase().includes("wrong");
      entry.proofLabels = match ? [entry.itemType, "Indoors", "Person"] : ["Chair", "Furniture", "Room"];
      entry.proofCheck = match ? "Match" : "Mismatch";
      entry.status = match ? "Delivered" : "Flagged";
      if (match && entry.kind === "Demand") findNgo(entry.ngoId).demandsCompleted += 1;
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

  async clearProofOverdue(ngoId) {
    need("Admin");
    return done(Object.assign(findNgo(ngoId), { proofOverdue: false }));
  },

  async reviewProof(entryId, approve) {
    need("Admin");
    const entry = findEntry(entryId);
    if (entry.status !== "Flagged" || !entry.proofKey) throw new Error("This entry has no proof waiting for review.");
    if (approve) {
      entry.status = "Delivered";
      if (entry.kind === "Demand") findNgo(entry.ngoId).demandsCompleted += 1;
    } else {
      // Stays Flagged with no proof, so the NGO is asked for a new photo.
      delete entry.proofKey;
      delete entry.proofLabels;
      delete entry.proofCheck;
      findNgo(entry.ngoId).proofOverdue = true;
    }
    return done(entry);
  },

  async rejectEntry(entryId) {
    need("Admin");
    const entry = findEntry(entryId);
    if (entry.status !== "Open" && entry.status !== "PartlyFunded") {
      throw new Error("Only an entry that is still collecting money can be rejected.");
    }
    state.fund.balancePaise += entry.amountRaisedPaise;
    entry.amountRaisedPaise = 0;
    entry.status = "Cancelled";
    return done(entry);
  },

  getFundState: async () => done(state.fund),

  async setDemoDate(day) {
    need("Admin");
    state.fund.simulatedToday = day;
    return done(state.fund);
  },

  async runSantaFundPayout() {
    need("Admin");
    if (state.fund.lastPayoutDate === today()) return done("Today's payout has already run. Nothing changed.");
    const open = state.entries.filter((e) => {
      const ngo = findNgo(e.ngoId);
      return (
        e.kind === "Demand" && (e.status === "Open" || e.status === "PartlyFunded") &&
        ngo.status === "Approved" && !ngo.proofOverdue
      );
    });
    const remaining = (e: Entry) => e.amountAskedPaise - e.amountRaisedPaise;
    const largest = Math.max(1, ...open.map(remaining));
    const score = (e: Entry) => {
      const ngo = findNgo(e.ngoId);
      const neglect = 1 - ngo.demandsCompleted / Math.max(1, ngo.demandsTotal);
      const waited = Math.min(Math.max(0, daysBetween(e.createdAt, today())) / 30, 1);
      return 50 * neglect + 30 * (1 - remaining(e) / largest) + 20 * waited;
    };
    let funded = 0;
    let paid = 0;
    for (const entry of [...open].sort((a, b) => score(b) - score(a))) {
      const amount = remaining(entry);
      if (amount > state.fund.balancePaise) continue;
      state.fund.balancePaise -= amount;
      Object.assign(entry, {
        amountRaisedPaise: entry.amountAskedPaise, status: "Funded", fundedAt: today(),
        orderBy: addDays(today(), 3), proofDue: addDays(today(), 15),
      });
      funded += 1;
      paid += amount;
    }
    state.fund.lastPayoutDate = today();
    return done(
      funded
        ? `Funded ${funded} ${funded === 1 ? "demand" : "demands"} for ${formatPaise(paid)}. ${formatPaise(state.fund.balancePaise)} left in the fund.`
        : "No open demand fits the fund's balance today.",
    );
  },

  async checkDeadlines() {
    need("Admin");
    const late = state.entries.filter(
      (e) =>
        (e.status === "Funded" && e.orderBy && e.orderBy < today()) ||
        (e.status === "Ordered" && e.proofDue && e.proofDue < today()),
    );
    for (const entry of late) {
      entry.status = "Flagged";
      findNgo(entry.ngoId).proofOverdue = true;
    }
    return done(late.length ? `Flagged ${late.length} late ${late.length === 1 ? "entry" : "entries"}.` : "Nothing is late.");
  },

  async runMonthlyClose() {
    need("Admin");
    return done(`${formatPaise(state.fund.balancePaise)} carries over into next month's Santa Fund.`);
  },
};
