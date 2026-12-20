// Gives the demo entries real item photos and real product links, on a backend that already has
// people's own data. It changes ONLY rows whose id starts with "seed-entry-" or "seed-gift-":
// every other NGO, entry and gift (for example a real NGO's) is left alone, and nothing is deleted.
//
//   npm run demo-photos             show what would change
//   npm run demo-photos -- --apply  upload the photos and update the rows
//
// Photos come from public/seed-photos/, which holds each file under its S3 key. Uploading needs the
// AWS CLI signed in to the same account (AWS_PROFILE). Money is only changed on an entry that still
// has exactly the money the old seed gave it, so a real gift made on a demo entry is never undone;
// those entries get the photo and link only.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { AppSyncClient, paginateListGraphqlApis } from "@aws-sdk/client-appsync";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { todayIST } from "../src/lib/dates";
import { buildSeed } from "../src/lib/seed";

const OUTPUTS = "amplify_outputs.json";
const PHOTOS = "public/seed-photos";
const apply = process.argv.includes("--apply");

// What the previous seed put on each entry, by id: [amountAskedPaise, amountRaisedPaise].
const OLD_MONEY: Record<string, [number, number]> = {
  "seed-entry-1": [4_000_00, 0], "seed-entry-2": [12_000_00, 0], "seed-entry-3": [2_000_00, 0],
  "seed-entry-4": [14_700_00, 14_700_00], "seed-entry-5": [8_100_00, 8_100_00], "seed-entry-6": [13_500_00, 13_500_00],
  "seed-entry-7": [11_400_00, 11_400_00], "seed-entry-8": [18_000_00, 18_000_00], "seed-entry-9": [1_200_00, 600_00],
  "seed-entry-10": [1_850_00, 0], "seed-entry-11": [950_00, 0], "seed-entry-12": [500_00, 250_00],
  "seed-entry-13": [1_600_00, 1_200_00], "seed-entry-14": [2_400_00, 0], "seed-entry-15": [700_00, 700_00],
  "seed-entry-16": [800_00, 800_00],
};
// The demo donor's gifts and the entry each belongs to.
const GIFTS: Record<string, string> = { "seed-gift-pooja": "seed-entry-15", "seed-gift-riya": "seed-entry-9", "seed-gift-neha": "seed-entry-16" };
const OLD_GIFT: Record<string, number> = { "seed-gift-pooja": 700_00, "seed-gift-riya": 600_00, "seed-gift-neha": 800_00 };

if (!existsSync(OUTPUTS)) throw new Error(`${OUTPUTS} is missing.`);
const outputs = JSON.parse(readFileSync(OUTPUTS, "utf8")) as {
  auth: { aws_region: string };
  data: { url: string };
  storage: { bucket_name: string };
};
const region = outputs.auth.aws_region;
const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region }), { marshallOptions: { removeUndefinedValues: true } });

async function findApiId(): Promise<string> {
  for await (const page of paginateListGraphqlApis({ client: new AppSyncClient({ region }) }, {})) {
    const api = page.graphqlApis?.find((a) => a.uris?.GRAPHQL === outputs.data.url);
    if (api?.apiId) return api.apiId;
  }
  throw new Error(`No API at ${outputs.data.url} in this AWS account. Check AWS_PROFILE.`);
}
const apiId = await findApiId();
const table = (name: string) => `${name}-${apiId}-NONE`;

/** raisedBefore stops the write if someone gave to the entry after it was read. */
function update(tableName: string, id: string, fields: Record<string, unknown>, raisedBefore?: number) {
  const names = Object.keys(fields);
  return db.send(
    new UpdateCommand({
      TableName: table(tableName),
      Key: { id },
      ConditionExpression: raisedBefore === undefined ? "attribute_exists(id)" : "amountRaisedPaise = :raisedBefore",
      UpdateExpression: `SET ${names.map((n, i) => `#k${i} = :v${i}`).join(", ")}, updatedAt = :now`,
      ExpressionAttributeNames: Object.fromEntries(names.map((n, i) => [`#k${i}`, n])),
      ExpressionAttributeValues: { ...Object.fromEntries(names.map((n, i) => [`:v${i}`, fields[n]])), ":now": new Date().toISOString(), ":raisedBefore": raisedBefore },
    }),
  );
}

const seed = buildSeed(todayIST());
const moneyChanged = new Set<string>();

for (const entry of seed.entries) {
  const live = (await db.send(new GetCommand({ TableName: table("Entry"), Key: { id: entry.id } }))).Item;
  if (!live) {
    console.log(`${entry.id} (${entry.item}): not on this backend, skipped.`);
    continue;
  }
  const fields: Record<string, unknown> = { item: entry.item, priceLink: entry.priceLink, mrpPaise: entry.mrpPaise, mediaKey: entry.mediaKey };
  if (entry.proofKey) fields.proofKey = entry.proofKey;
  const [askedBefore, raisedBefore] = OLD_MONEY[entry.id] ?? [-1, -1];
  const untouched = live.amountAskedPaise === askedBefore && live.amountRaisedPaise === raisedBefore && live.status === entry.status;
  if (untouched) {
    Object.assign(fields, { unitPricePaise: entry.unitPricePaise, amountAskedPaise: entry.amountAskedPaise, amountRaisedPaise: entry.amountRaisedPaise });
    moneyChanged.add(entry.id);
  } else if (entry.unitPricePaise > live.mrpPaise || entry.mrpPaise < live.unitPricePaise) {
    // Keep the live price; only make sure the MRP is not below it.
    fields.mrpPaise = Math.max(entry.mrpPaise, live.unitPricePaise);
  }
  console.log(`${entry.id} (${live.item} -> ${entry.item}): photo + link${untouched ? " + price" : ", price kept (it has real gifts or a new status)"}`);
  if (apply) await update("Entry", entry.id, fields, untouched ? raisedBefore : undefined);
}

for (const [giftId, entryId] of Object.entries(GIFTS)) {
  const live = (await db.send(new GetCommand({ TableName: table("Donation"), Key: { id: giftId } }))).Item;
  const entry = seed.entries.find((e) => e.id === entryId)!;
  if (!live || !moneyChanged.has(entryId) || live.amountPaise !== OLD_GIFT[giftId]) continue;
  console.log(`${giftId}: ${live.amountPaise / 100} -> ${entry.amountRaisedPaise / 100} rupees`);
  if (apply) await update("Donation", giftId, { amountPaise: entry.amountRaisedPaise, entryLabel: `${entry.item}, ${entry.ngoName}` });
}

const s3 = ["s3", "cp", PHOTOS, `s3://${outputs.storage.bucket_name}/`, "--recursive", "--exclude", "*", "--include", "*.jpg", "--content-type", "image/jpeg", "--region", region];
if (apply) {
  execFileSync("aws", s3, { stdio: "inherit" });
  console.log("Done. Reload the site to see the photos.");
} else {
  console.log(`\nWould upload ${PHOTOS} with: aws ${s3.join(" ")}\nRun again with --apply to make these changes.`);
}
