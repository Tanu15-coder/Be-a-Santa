import { defineFunction } from "@aws-amplify/backend";

// Runs on the Entry table's DynamoDB stream and writes Notification rows when an entry
// becomes Funded, Ordered, Delivered or Flagged. It lives in the data stack because its
// trigger is a data table.
export const notify = defineFunction({
  name: "notify",
  entry: "./handler.ts",
  timeoutSeconds: 30,
  resourceGroupName: "data",
});
