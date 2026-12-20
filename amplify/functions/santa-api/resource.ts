import { defineFunction } from "@aws-amplify/backend";

// One Lambda for every rule in the Build Spec, routed by the GraphQL field name.
// It also runs the Santa Fund payout every day at 00:05 IST (18:35 UTC).
export const santaApi = defineFunction({
  name: "santa-api",
  entry: "./handler.ts",
  timeoutSeconds: 30,
  schedule: "35 18 * * ? *",
  resourceGroupName: "data",
});
