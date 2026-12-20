import { randomUUID } from "node:crypto";
import type { AppSyncIdentityCognito, AppSyncResolverEvent } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  TransactWriteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { DetectLabelsCommand, RekognitionClient } from "@aws-sdk/client-rekognition";
import { TextractClient } from "@aws-sdk/client-textract";
import type { BeneficiaryGroup, Entry, EntryKind, FundState, ItemKeyword, Ngo } from "../../../src/types/models";
import { addDays, currentDay } from "../../../src/lib/dates";
import { checkDocumentText } from "../../../src/lib/docCheck";
import { applyDonation, donationProblem } from "../../../src/lib/funding";
import { giftsToEntries } from "../../../src/lib/gifts";
import { formatRupees } from "../../../src/lib/money";
import { payoutDue, planPayout } from "../../../src/lib/payout";
import { isVideoKey, proofCheck } from "../../../src/lib/proof";
import { amountProblem, postingBlock, productProblem, wishProblem } from "../../../src/lib/rules";
import { rankDemands, rankWishes } from "../../../src/lib/scores";
import type { Donation, FundLedgerRow } from "../../../src/lib/backend/types";
import { readDocuments } from "./textract";

// Every rule from the Build Spec in one Lambda, routed by the GraphQL field name.
// The scoring, payout and donation rules come from src/lib, shared with the site and its tests.
// Tables are small for the demo, so reads are Scans; switch to the secondary indexes if they grow.

const db = DynamoDBDocumentClient.from(new DynamoDBClient(), { marshallOptions: { removeUndefinedValues: true } });
const rekognition = new RekognitionClient();
const textract = new TextractClient();

const T = {
  entry: process.env.ENTRY_TABLE!,
  ngo: process.env.NGO_TABLE!,
  donation: process.env.DONATION_TABLE!,
  ledger: process.env.FUND_LEDGER_TABLE!,
  fund: process.env.FUND_STATE_TABLE!,
  profile: process.env.USER_PROFILE_TABLE!,
};

type Args = Record<string, unknown>;
/** Amplify sends the operation name at the top level, not under info as a plain AppSync Lambda resolver does. */
type ApiEvent = AppSyncResolverEvent<Args> & { fieldName: string };
type Event = ApiEvent | { source?: string; "detail-type"?: string };

const now = () => new Date().toISOString();
/** The fields Amplify Data expects on every row it reads. */
const stamp = (typename: string) => ({ __typename: typename, createdAt: now(), updatedAt: now() });

async function scan<T>(table: string): Promise<T[]> {
  const items: T[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    const page = await db.send(new ScanCommand({ TableName: table, ExclusiveStartKey: start }));
    items.push(...((page.Items ?? []) as T[]));
    start = page.LastEvaluatedKey;
  } while (start);
  return items;
}

async function getFund(): Promise<FundState & { id: string }> {
  const got = await db.send(new GetCommand({ TableName: T.fund, Key: { id: "main" } }));
  if (got.Item) return got.Item as FundState & { id: string };
  const fresh = { id: "main", balancePaise: 0, ...stamp("FundState") };
  await db.send(new PutCommand({ TableName: T.fund, Item: fresh, ConditionExpression: "attribute_not_exists(id)" })).catch(() => undefined);
  return fresh;
}

async function getEntry(id: string): Promise<Entry> {
  const got = await db.send(new GetCommand({ TableName: T.entry, Key: { id } }));
  if (!got.Item) throw new Error("That entry doesn't exist.");
  return got.Item as Entry;
}

/** Amplify stores owner fields as "sub::username". */
function ownerOf(event: AppSyncResolverEvent<Args>): string {
  const id = event.identity as AppSyncIdentityCognito | null;
  if (!id?.sub) throw new Error("Please log in first.");
  return `${id.sub}::${id.username}`;
}

/** The donor's chosen display name, never their email: it appears on the public Santa Fund ledger. */
async function displayName(event: AppSyncResolverEvent<Args>): Promise<string> {
  const sub = (event.identity as AppSyncIdentityCognito | null)?.sub;
  if (!sub) return "A donor";
  const got = await db.send(new GetCommand({ TableName: T.profile, Key: { id: sub } }));
  const name = (got.Item?.displayName as string | undefined)?.trim();
  return name || "A donor";
}

async function myNgo(event: AppSyncResolverEvent<Args>): Promise<Ngo> {
  const owner = ownerOf(event);
  const ngo = (await scan<Ngo>(T.ngo)).find((n) => n.owner === owner);
  if (!ngo) throw new Error("Register your NGO first.");
  return ngo;
}

async function myEntry(event: AppSyncResolverEvent<Args>, entryId: string): Promise<Entry> {
  const [ngo, entry] = await Promise.all([myNgo(event), getEntry(entryId)]);
  if (entry.ngoId !== ngo.id) throw new Error("This entry belongs to another NGO.");
  return entry;
}

const isConditionFailure = (e: unknown) =>
  e instanceof Error && (e.name === "ConditionalCheckFailedException" || e.name === "TransactionCanceledException");

// ---------- NGO ----------

async function createEntry(event: AppSyncResolverEvent<Args>) {
  const a = event.arguments as {
    kind: EntryKind; item: string; itemKeyword: ItemKeyword; quantity: number; unitPricePaise: number;
    priceLink?: string; priceProofKey?: string; mrpPaise: number; beneficiaryFirstName?: string; ageGroup?: string; beneficiaryGroup?: BeneficiaryGroup;
    story?: string; mediaKey?: string; personKey?: string; videoKey?: string;
  };
  const ngo = await myNgo(event);
  const mine = (await scan<Entry>(T.entry)).filter((e) => e.ngoId === ngo.id);
  const amountAskedPaise = a.quantity * a.unitPricePaise;
  const problem =
    postingBlock(ngo, mine, a.kind) ??
    (!Number.isInteger(a.quantity) || a.quantity < 1 ? "Quantity must be at least 1." : null) ??
    (!Number.isInteger(a.unitPricePaise) || a.unitPricePaise < 100 ? "The price must be at least ₹1." : null) ??
    (a.unitPricePaise > a.mrpPaise ? `The price can't be above the ${a.priceLink ? "MRP" : "shop price"} of ${formatRupees(a.mrpPaise)}.` : null) ??
    amountProblem(a.kind, amountAskedPaise) ??
    productProblem(a) ??
    (a.kind === "Wish" ? wishProblem(a) : null);
  if (problem) throw new Error(problem);

  const entry = {
    id: randomUUID(),
    ngoId: ngo.id, ngoName: ngo.name, ngoCity: ngo.city,
    kind: a.kind, item: a.item.trim(), itemKeyword: a.itemKeyword, quantity: a.quantity,
    unitPricePaise: a.unitPricePaise, mrpPaise: a.mrpPaise, priceLink: a.priceLink || undefined, priceProofKey: a.priceProofKey,
    amountAskedPaise, amountRaisedPaise: 0, status: "Open",
    beneficiaryFirstName: a.beneficiaryFirstName, ageGroup: a.ageGroup, beneficiaryGroup: a.beneficiaryGroup,
    story: a.story, mediaKey: a.mediaKey, personKey: a.personKey, videoKey: a.videoKey,
    ...stamp("Entry"),
  };
  await db.send(
    new TransactWriteCommand({
      TransactItems: [
        { Put: { TableName: T.entry, Item: entry } },
        ...(a.kind === "Demand"
          ? [{ Update: { TableName: T.ngo, Key: { id: ngo.id }, UpdateExpression: "ADD demandsTotal :one", ExpressionAttributeValues: { ":one": 1 } } }]
          : []),
      ],
    }),
  );
  return entry;
}

async function markOrdered(event: AppSyncResolverEvent<Args>) {
  const entry = await myEntry(event, event.arguments.entryId as string);
  if (entry.status !== "Funded") throw new Error("Only a fully funded entry can be marked as ordered.");
  const today = currentDay(await getFund());
  const res = await db.send(
    new UpdateCommand({
      TableName: T.entry, Key: { id: entry.id },
      UpdateExpression: "SET #s = :ordered, orderedAt = :today, updatedAt = :now",
      ConditionExpression: "#s = :funded",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":ordered": "Ordered", ":funded": "Funded", ":today": today, ":now": now() },
      ReturnValues: "ALL_NEW",
    }),
  );
  return res.Attributes;
}

/** Delivered, and for a demand one more completed on the NGO's counter. */
async function deliver(entry: Entry, today: string, extra: Record<string, unknown> = {}) {
  const sets = Object.keys(extra).map((k) => `#${k} = :${k}`);
  const names = Object.fromEntries(Object.keys(extra).map((k) => [`#${k}`, k]));
  const values = Object.fromEntries(Object.entries(extra).map(([k, v]) => [`:${k}`, v]));
  await db.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          Update: {
            TableName: T.entry, Key: { id: entry.id },
            UpdateExpression: `SET #s = :delivered, deliveredAt = :today, updatedAt = :now${sets.length ? ", " + sets.join(", ") : ""}`,
            ConditionExpression: "#s <> :delivered",
            ExpressionAttributeNames: { "#s": "status", ...names },
            ExpressionAttributeValues: { ":delivered": "Delivered", ":today": today, ":now": now(), ...values },
          },
        },
        ...(entry.kind === "Demand"
          ? [{ Update: { TableName: T.ngo, Key: { id: entry.ngoId }, UpdateExpression: "ADD demandsCompleted :one", ExpressionAttributeValues: { ":one": 1 } } }]
          : []),
      ],
    }),
  );
  return getEntry(entry.id);
}

async function submitProof(event: AppSyncResolverEvent<Args>) {
  const proofKey = event.arguments.proofKey as string;
  const entry = await myEntry(event, event.arguments.entryId as string);
  if (entry.status !== "Ordered" && entry.status !== "Funded") throw new Error("Proof can only be added to a funded entry.");
  const today = currentDay(await getFund());

  let labels: string[] = [];
  const bucket = process.env.STORAGE_BUCKET;
  if (bucket && !isVideoKey(proofKey) && entry.itemKeyword !== "Other") {
    const res = await rekognition.send(
      new DetectLabelsCommand({ Image: { S3Object: { Bucket: bucket, Name: proofKey } }, MaxLabels: 20, MinConfidence: 70 }),
    );
    labels = (res.Labels ?? []).map((l) => l.Name ?? "").filter(Boolean);
  }
  const check = bucket ? proofCheck(entry.itemKeyword, labels, proofKey) : "Manual";
  if (check === "Match") return deliver(entry, today, { proofKey, proofLabels: labels, proofCheck: check });

  const res = await db.send(
    new UpdateCommand({
      TableName: T.entry, Key: { id: entry.id },
      UpdateExpression: "SET #s = :flagged, proofKey = :key, proofLabels = :labels, proofCheck = :check, updatedAt = :now",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":flagged": "Flagged", ":key": proofKey, ":labels": labels, ":check": check, ":now": now() },
      ReturnValues: "ALL_NEW",
    }),
  );
  return res.Attributes;
}

/**
 * NGO verification, step 1 of 2: Textract reads the registration documents and the typed
 * name, registration number, PAN and Darpan ID are compared with what it found.
 * Step 2 is the admin, who sees both side by side and approves or rejects by hand.
 */
async function checkNgoDocuments(event: AppSyncResolverEvent<Args>) {
  const ngoId = event.arguments.ngoId as string;
  const got = await db.send(new GetCommand({ TableName: T.ngo, Key: { id: ngoId } }));
  const ngo = got.Item as Ngo | undefined;
  if (!ngo) throw new Error("That NGO doesn't exist.");
  const groups = ((event.identity as AppSyncIdentityCognito | null)?.groups ?? []) as string[];
  if (!groups.includes("Admin") && ngo.owner !== ownerOf(event)) throw new Error("You can only check your own NGO's documents.");

  const bucket = process.env.STORAGE_BUCKET;
  if (!bucket) throw new Error("Document storage isn't set up.");
  const docs = await readDocuments(textract, bucket, ngo.docKeys ?? []);
  const check = checkDocumentText(ngo, docs.text, currentDay(await getFund()), { read: docs.read, failed: docs.failed });
  const docCheck = JSON.stringify(check);
  await db.send(
    new UpdateCommand({
      TableName: T.ngo, Key: { id: ngoId },
      UpdateExpression: "SET docCheck = :check, updatedAt = :now",
      ExpressionAttributeValues: { ":check": docCheck, ":now": now() },
    }),
  );
  return { ngoId, docCheck };
}

/** Who gave to the caller's own entries, by name and short donor ID. */
async function getMyNgoGifts(event: AppSyncResolverEvent<Args>) {
  const ngo = await myNgo(event);
  const [entries, donations, ledger] = await Promise.all([scan<Entry>(T.entry), scan<Donation>(T.donation), scan<FundLedgerRow>(T.ledger)]);
  return giftsToEntries(entries.filter((e) => e.ngoId === ngo.id).map((e) => e.id), donations, ledger);
}

// ---------- Donor ----------

async function donate(event: AppSyncResolverEvent<Args>) {
  const { target, entryId, amountPaise } = event.arguments as { target: "Entry" | "SantaFund"; entryId?: string; amountPaise: number };
  const donorId = ownerOf(event);
  const donorName = await displayName(event);
  const fund = await getFund();
  const today = currentDay(fund);
  const donationId = randomUUID();

  if (target === "SantaFund") {
    const problem = donationProblem(null, amountPaise);
    if (problem) throw new Error(problem);
    await db.send(
      new TransactWriteCommand({
        TransactItems: [
          { Put: { TableName: T.donation, Item: { id: donationId, donorId, donorName, target, entryLabel: "Santa Fund", amountPaise, status: "Paid", ...stamp("Donation") } } },
          { Update: { TableName: T.fund, Key: { id: "main" }, UpdateExpression: "ADD balancePaise :amt SET updatedAt = :now", ExpressionAttributeValues: { ":amt": amountPaise, ":now": now() } } },
          { Put: { TableName: T.ledger, Item: { id: randomUUID(), type: "In", amountPaise, donationId, note: `Gift from ${donorName}`, day: today, ...stamp("FundLedger") } } },
        ],
      }),
    );
    return { donationId, fundBalancePaise: fund.balancePaise + amountPaise };
  }

  if (!entryId) throw new Error("Choose a wish or demand to give to.");
  // Two donors can pay at the same moment: the condition on the old amount makes the second retry.
  for (let attempt = 0; attempt < 3; attempt++) {
    const entry = await getEntry(entryId);
    const update = applyDonation(entry, amountPaise, today); // throws "Only ₹X is left on this wish."
    const funded = update.status === "Funded";
    try {
      await db.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: T.donation,
                Item: { id: donationId, donorId, donorName, target, entryId, entryLabel: `${entry.item}, ${entry.ngoName}`, amountPaise, status: "Paid", ...stamp("Donation") },
              },
            },
            {
              Update: {
                TableName: T.entry, Key: { id: entryId },
                UpdateExpression:
                  "SET amountRaisedPaise = :raised, #s = :status, updatedAt = :now" +
                  (funded ? ", fundedAt = :fundedAt, orderBy = :orderBy, proofDue = :proofDue" : ""),
                ConditionExpression: "amountRaisedPaise = :old AND #s IN (:open, :partly)",
                ExpressionAttributeNames: { "#s": "status" },
                ExpressionAttributeValues: {
                  ":raised": update.amountRaisedPaise, ":status": update.status, ":now": now(), ":old": entry.amountRaisedPaise,
                  ":open": "Open", ":partly": "PartlyFunded",
                  ...(funded ? { ":fundedAt": update.fundedAt, ":orderBy": update.orderBy, ":proofDue": update.proofDue } : {}),
                },
              },
            },
          ],
        }),
      );
      return { donationId, entryId, amountRaisedPaise: update.amountRaisedPaise, status: update.status };
    } catch (e) {
      if (!isConditionFailure(e)) throw e;
    }
  }
  const latest = await getEntry(entryId);
  throw new Error(donationProblem(latest, amountPaise) ?? "Someone else just gave to this. Please try again.");
}

// ---------- Admin ----------

async function reviewProof(event: AppSyncResolverEvent<Args>) {
  const entry = await getEntry(event.arguments.entryId as string);
  if (entry.status !== "Flagged" || !entry.proofKey) throw new Error("This entry has no proof waiting for review.");
  if (!event.arguments.approve) return entry;
  return deliver(entry, currentDay(await getFund()));
}

async function setDemoDate(event: AppSyncResolverEvent<Args>) {
  const { date, days } = event.arguments as { date?: string | null; days?: number | null };
  const fund = await getFund();
  const next = date ?? (days ? addDays(currentDay(fund), days) : null);
  if (next && !/^\d{4}-\d{2}-\d{2}$/.test(next)) throw new Error("Use a date like 2026-12-26.");
  const res = await db.send(
    new UpdateCommand({
      TableName: T.fund, Key: { id: "main" },
      UpdateExpression: next ? "SET simulatedToday = :d, updatedAt = :now" : "REMOVE simulatedToday SET updatedAt = :now",
      ExpressionAttributeValues: next ? { ":d": next, ":now": now() } : { ":now": now() },
      ReturnValues: "ALL_NEW",
    }),
  );
  return res.Attributes;
}

/** Funds open demands from the top of the leaderboard while money lasts; never part-pays. */
async function runSantaFundPayout(force: boolean) {
  const fund = await getFund();
  const today = currentDay(fund);
  if (!payoutDue(fund, today, force)) return { ran: false, funded: [], skipped: [], balancePaise: fund.balancePaise };

  const [entries, ngos] = await Promise.all([scan<Entry>(T.entry), scan<Ngo>(T.ngo)]);
  const plan = planPayout(entries, ngos, fund.balancePaise, today);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const funded = [];
  const skipped = [...plan.skipped];

  for (const line of plan.funded) {
    const entry = byId.get(line.entryId)!;
    const u = plan.updates[line.entryId];
    try {
      await db.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: T.fund, Key: { id: "main" },
                UpdateExpression: "SET balancePaise = balancePaise - :amt, updatedAt = :now",
                ConditionExpression: "balancePaise >= :amt",
                ExpressionAttributeValues: { ":amt": line.amountPaise, ":now": now() },
              },
            },
            {
              Update: {
                TableName: T.entry, Key: { id: entry.id },
                UpdateExpression: "SET amountRaisedPaise = :raised, #s = :funded, fundedAt = :fundedAt, orderBy = :orderBy, proofDue = :proofDue, updatedAt = :now",
                ConditionExpression: "amountRaisedPaise = :old AND #s IN (:open, :partly)",
                ExpressionAttributeNames: { "#s": "status" },
                ExpressionAttributeValues: {
                  ":raised": u.amountRaisedPaise, ":funded": "Funded", ":fundedAt": u.fundedAt, ":orderBy": u.orderBy,
                  ":proofDue": u.proofDue, ":now": now(), ":old": entry.amountRaisedPaise, ":open": "Open", ":partly": "PartlyFunded",
                },
              },
            },
            {
              Put: {
                TableName: T.ledger,
                Item: { id: randomUUID(), type: "Payout", amountPaise: line.amountPaise, entryId: entry.id, note: `${entry.item}, ${entry.ngoName}`, day: today, ...stamp("FundLedger") },
              },
            },
          ],
        }),
      );
      funded.push(line);
    } catch (e) {
      if (!isConditionFailure(e)) throw e;
      skipped.push(line); // a donor finished it first, or the balance changed
    }
  }

  const res = await db.send(
    new UpdateCommand({
      TableName: T.fund, Key: { id: "main" },
      UpdateExpression: "SET lastPayoutDay = :today, updatedAt = :now",
      ExpressionAttributeValues: { ":today": today, ":now": now() },
      ReturnValues: "ALL_NEW",
    }),
  );
  return { ran: true, funded, skipped, balancePaise: (res.Attributes as FundState).balancePaise };
}

// ---------- Public ----------

async function getNgoLeaderboard() {
  const [entries, ngos, fund] = await Promise.all([scan<Entry>(T.entry), scan<Ngo>(T.ngo), getFund()]);
  return rankDemands(entries, ngos, currentDay(fund)).map((d) => ({
    rank: d.rank, entryId: d.entry.id, ngoId: d.entry.ngoId, ngoName: d.entry.ngoName, ngoCity: d.entry.ngoCity,
    item: d.entry.item, remainingPaise: d.remainingPaise, score: d.score,
    neglect: d.neglect, affordability: d.affordability, waiting: d.waiting,
  }));
}

async function getWishFeed(event: AppSyncResolverEvent<Args>) {
  const { city, ageGroup, itemKeyword } = event.arguments as { city?: string; ageGroup?: string; itemKeyword?: string };
  const [entries, ngos, fund] = await Promise.all([scan<Entry>(T.entry), scan<Ngo>(T.ngo), getFund()]);
  return rankWishes(entries, currentDay(fund), ngos)
    .filter((w) => (!city || w.entry.ngoCity === city) && (!ageGroup || w.entry.ageGroup === ageGroup) && (!itemKeyword || w.entry.itemKeyword === itemKeyword))
    .map((w) => ({
      rank: w.rank, entryId: w.entry.id, ngoId: w.entry.ngoId, ngoName: w.entry.ngoName, ngoCity: w.entry.ngoCity,
      item: w.entry.item, itemKeyword: w.entry.itemKeyword, beneficiaryFirstName: w.entry.beneficiaryFirstName,
      ageGroup: w.entry.ageGroup, beneficiaryGroup: w.entry.beneficiaryGroup, story: w.entry.story,
      mediaKey: w.entry.mediaKey, videoKey: w.entry.videoKey,
      amountAskedPaise: w.entry.amountAskedPaise, amountRaisedPaise: w.entry.amountRaisedPaise,
      remainingPaise: w.remainingPaise, score: w.score,
      remainingPoints: w.remaining, waitingPoints: w.waiting, storyPoints: w.story,
    }));
}

// ---------- Router ----------

export const handler = async (event: Event) => {
  // The daily EventBridge schedule has no GraphQL field: it is the Santa Fund payout.
  if (!("fieldName" in event)) return runSantaFundPayout(false);

  switch (event.fieldName) {
    case "createEntry": return createEntry(event);
    case "markOrdered": return markOrdered(event);
    case "submitProof": return submitProof(event);
    case "donate": return donate(event);
    case "reviewProof": return reviewProof(event);
    case "checkNgoDocuments": return checkNgoDocuments(event);
    case "setDemoDate": return setDemoDate(event);
    case "runSantaFundPayout": return runSantaFundPayout(Boolean(event.arguments.force));
    case "getMyNgoGifts": return getMyNgoGifts(event);
    case "getNgoLeaderboard": return getNgoLeaderboard();
    case "getWishFeed": return getWishFeed(event);
    default: throw new Error(`Unknown operation ${event.fieldName}`);
  }
};
