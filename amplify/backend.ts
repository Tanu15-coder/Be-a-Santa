import { defineBackend } from "@aws-amplify/backend";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import { auth } from "./auth/resource";
import { postConfirmation } from "./auth/post-confirmation/resource";
import { data } from "./data/resource";
import { santaApi } from "./functions/santa-api/resource";
import { storage } from "./storage/resource";

const backend = defineBackend({ auth, data, storage, santaApi, postConfirmation });

// santa-api writes money and status straight to DynamoDB in transactions, which the
// Amplify data client can't do, so it gets each table's name and read/write access.
const api = backend.santaApi.resources.lambda;
const tables = backend.data.resources.tables;
const env = backend.santaApi.addEnvironment.bind(backend.santaApi);
for (const [model, variable] of [
  ["Entry", "ENTRY_TABLE"],
  ["Ngo", "NGO_TABLE"],
  ["Donation", "DONATION_TABLE"],
  ["FundLedger", "FUND_LEDGER_TABLE"],
  ["FundState", "FUND_STATE_TABLE"],
  ["UserProfile", "USER_PROFILE_TABLE"],
] as const) {
  tables[model].grantReadWriteData(api);
  env(variable, tables[model].tableName);
}

// Delivery proof: Rekognition reads the photo from the bucket.
backend.storage.resources.bucket.grantRead(api);
env("STORAGE_BUCKET", backend.storage.resources.bucket.bucketName);
api.addToRolePolicy(new PolicyStatement({ actions: ["rekognition:DetectLabels"], resources: ["*"] }));
