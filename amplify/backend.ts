import { defineBackend } from "@aws-amplify/backend";
import { Stack } from "aws-cdk-lib";
import { StreamViewType } from "aws-cdk-lib/aws-dynamodb";
import { Effect, Policy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { EventSourceMapping, StartingPosition } from "aws-cdk-lib/aws-lambda";
import { auth } from "./auth/resource";
import { postConfirmation } from "./auth/post-confirmation/resource";
import { data } from "./data/resource";
import { notify } from "./functions/notify/resource";
import { santaApi } from "./functions/santa-api/resource";
import { storage } from "./storage/resource";

const backend = defineBackend({ auth, data, storage, santaApi, notify, postConfirmation });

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
// NGO verification: Textract reads the registration documents from the same bucket.
api.addToRolePolicy(new PolicyStatement({ actions: ["textract:DetectDocumentText"], resources: ["*"] }));

// Notifications: a DynamoDB stream on the Entry table triggers the notify Lambda, which
// writes Notification rows for the NGO and the entry's donors when the status changes.
const notifyFn = backend.notify.resources.lambda;
backend.data.resources.cfnResources.amplifyDynamoDbTables["Entry"].streamSpecification = {
  streamViewType: StreamViewType.NEW_AND_OLD_IMAGES,
};
for (const [model, variable] of [
  ["Ngo", "NGO_TABLE"],
  ["Donation", "DONATION_TABLE"],
  ["Notification", "NOTIFICATION_TABLE"],
] as const) {
  if (model === "Notification") tables[model].grantWriteData(notifyFn);
  else tables[model].grantReadData(notifyFn);
  backend.notify.addEnvironment(variable, tables[model].tableName);
}
const entryTable = tables["Entry"];
const streamPolicy = new Policy(Stack.of(entryTable), "NotifyEntryStreamPolicy", {
  statements: [
    new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["dynamodb:DescribeStream", "dynamodb:GetRecords", "dynamodb:GetShardIterator", "dynamodb:ListStreams"],
      resources: [`${entryTable.tableArn}/stream/*`],
    }),
  ],
});
notifyFn.role?.attachInlinePolicy(streamPolicy);
const streamMapping = new EventSourceMapping(Stack.of(entryTable), "NotifyEntryStreamMapping", {
  target: notifyFn,
  eventSourceArn: entryTable.tableStreamArn,
  startingPosition: StartingPosition.LATEST,
  batchSize: 25,
  retryAttempts: 3,
});
streamMapping.node.addDependency(streamPolicy);
