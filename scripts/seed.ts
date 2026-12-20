// Loads the demo NGOs, entries, Santa Fund and demo accounts into the backend that amplify_outputs.json points to.
//
//   npm run seed              only works while there are no entries yet
//   npm run seed -- --reset   first DELETES every NGO, entry, gift, ledger row and notification
//
// Set AWS_PROFILE to choose the AWS login. The demo accounts share one password, kept in .env.demo
// (ignored by git) and created on the first run.

import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { AppSyncClient, paginateListGraphqlApis } from "@aws-sdk/client-appsync";
import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminGetUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, paginateScan, PutCommand } from "@aws-sdk/lib-dynamodb";
import { todayIST } from "../src/lib/dates";
import { buildSeed } from "../src/lib/seed";
import type { Entry, Role } from "../src/types/models";

const OUTPUTS = "amplify_outputs.json";
const PASSWORD_FILE = ".env.demo";
const TABLES = ["Ngo", "Entry", "Donation", "FundLedger", "FundState", "Notification"] as const;
type Table = (typeof TABLES)[number] | "UserProfile";

const DEMO_USERS = [
  { key: "donor", email: "donor@beasanta.example", name: "Priya", role: "Donor" },
  { key: "org", email: "college@beasanta.example", name: "Sunrise College", role: "Donor", org: { isOrg: true, orgName: "Sunrise College", orgType: "College" } },
  { key: "ngo", email: "ngo@beasanta.example", name: "Meera", role: "NGO" },
  { key: "admin", email: "admin@beasanta.example", name: "Be a Santa admin", role: "Admin" },
] as const satisfies { key: string; email: string; name: string; role: Role; org?: object }[];

if (!existsSync(OUTPUTS)) throw new Error(`${OUTPUTS} is missing. Deploy a backend first: npx ampx sandbox`);
const outputs = JSON.parse(readFileSync(OUTPUTS, "utf8")) as {
  auth: { user_pool_id: string; aws_region: string };
  data: { url: string };
};
const region = outputs.auth.aws_region;
const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region }), { marshallOptions: { removeUndefinedValues: true } });
const cognito = new CognitoIdentityProviderClient({ region });
const UserPoolId = outputs.auth.user_pool_id;

/** Amplify names each table <Model>-<API id>-NONE. */
async function findApiId(): Promise<string> {
  for await (const page of paginateListGraphqlApis({ client: new AppSyncClient({ region }) }, {})) {
    const api = page.graphqlApis?.find((a) => a.uris?.GRAPHQL === outputs.data.url);
    if (api?.apiId) return api.apiId;
  }
  throw new Error(`No API at ${outputs.data.url} in this AWS account. Check AWS_PROFILE.`);
}

const apiId = await findApiId();
const tableName = (table: Table) => `${table}-${apiId}-NONE`;

function put(table: Table, row: object) {
  const now = new Date().toISOString();
  return db.send(new PutCommand({ TableName: tableName(table), Item: { __typename: table, createdAt: now, updatedAt: now, ...row } }));
}

async function ids(table: Table): Promise<string[]> {
  const found: string[] = [];
  for await (const page of paginateScan({ client: db }, { TableName: tableName(table), ProjectionExpression: "id" })) {
    found.push(...(page.Items ?? []).map((item) => item.id as string));
  }
  return found;
}

function demoPassword(): string {
  if (existsSync(PASSWORD_FILE)) {
    const saved = /^DEMO_PASSWORD=(.+)$/m.exec(readFileSync(PASSWORD_FILE, "utf8"))?.[1].trim();
    if (saved) return saved;
  }
  const password = `Santa-${randomBytes(6).toString("hex")}-9a`;
  writeFileSync(PASSWORD_FILE, `DEMO_PASSWORD=${password}\n`);
  return password;
}

/** Creates the account if needed, and returns the "sub::username" that owner fields hold. */
async function demoUser(user: (typeof DEMO_USERS)[number], password: string): Promise<string> {
  const Username = user.email;
  try {
    await cognito.send(
      new AdminCreateUserCommand({
        UserPoolId, Username, MessageAction: "SUPPRESS",
        UserAttributes: [
          { Name: "email", Value: user.email },
          { Name: "email_verified", Value: "true" },
          { Name: "name", Value: user.name },
          ...(user.role === "Admin" ? [] : [{ Name: "custom:role", Value: user.role }]),
        ],
      }),
    );
  } catch (e) {
    if ((e as Error).name !== "UsernameExistsException") throw e;
  }
  await cognito.send(new AdminSetUserPasswordCommand({ UserPoolId, Username, Password: password, Permanent: true }));
  await cognito.send(new AdminAddUserToGroupCommand({ UserPoolId, Username, GroupName: user.role }));
  const saved = await cognito.send(new AdminGetUserCommand({ UserPoolId, Username }));
  const sub = saved.UserAttributes!.find((a) => a.Name === "sub")!.Value!;
  const owner = `${sub}::${saved.Username}`;
  await put("UserProfile", { id: sub, owner, displayName: user.name, email: user.email, role: user.role, isOrg: false, ...("org" in user ? user.org : {}) });
  return owner;
}

// ---------- Run ----------

const existing = new Map(await Promise.all(TABLES.map(async (t) => [t, await ids(t)] as const)));
const total = [...existing.values()].reduce((sum, rows) => sum + rows.length, 0);
if (existing.get("Entry")!.length || existing.get("Ngo")!.length) {
  if (!process.argv.includes("--reset")) {
    throw new Error(`The database already has data (${total} rows). To delete all of it and load the demo data, run: npm run seed -- --reset`);
  }
  for (const [table, rows] of existing) {
    await Promise.all(rows.map((id) => db.send(new DeleteCommand({ TableName: tableName(table), Key: { id } }))));
  }
  console.log(`Deleted ${total} rows.`);
}

const password = demoPassword();
const owners = new Map<string, string>();
for (const user of DEMO_USERS) owners.set(user.key, await demoUser(user, password));

const today = todayIST();
const seed = buildSeed(today);
await Promise.all([
  ...seed.ngos.map((ngo) => put("Ngo", ngo.id === "ngo-gulmohar" ? { ...ngo, owner: owners.get("ngo") } : ngo)),
  ...seed.entries.map((entry) => put("Entry", entry)),
  ...seed.ledger.map((row, i) => put("FundLedger", { id: `seed-ledger-${i + 1}`, ...row, createdAt: `${row.day}T06:00:00.000Z` })),
  put("FundState", { id: "main", ...seed.fund }),
]);

// Gifts the demo donor already made, so My gifts has something to show. They match money already on these wishes.
const gifts = ["Pooja", "Riya", "Neha"] as const;
await Promise.all(
  gifts.map((name) => {
    const entry = seed.entries.find((e) => e.beneficiaryFirstName === name) as Entry;
    const amountPaise = entry.amountRaisedPaise;
    return put("Donation", {
      id: `seed-gift-${name.toLowerCase()}`, donorId: owners.get("donor"), donorName: "Priya", target: "Entry", entryId: entry.id,
      entryLabel: `${entry.item}, ${entry.ngoName}`, amountPaise, status: "Paid",
      createdAt: `${entry.fundedAt ?? entry.createdAt.slice(0, 10)}T06:00:00.000Z`,
    });
  }),
);

console.log(`Loaded ${seed.ngos.length} NGOs, ${seed.entries.length} entries and the Santa Fund.`);
console.log(`Demo accounts: ${DEMO_USERS.map((u) => u.email).join(", ")}. Their password is in ${PASSWORD_FILE}.`);
