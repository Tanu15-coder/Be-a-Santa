import type { PostConfirmationTriggerHandler } from "aws-lambda";
import { AdminAddUserToGroupCommand, CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";

const cognito = new CognitoIdentityProviderClient();

/** Puts a new user in the Donor or NGO group. Nobody can sign themselves up as Admin. */
export const handler: PostConfirmationTriggerHandler = async (event) => {
  const role = event.request.userAttributes["custom:role"];
  const group = role === "NGO" ? "NGO" : "Donor";
  await cognito.send(
    new AdminAddUserToGroupCommand({ UserPoolId: event.userPoolId, Username: event.userName, GroupName: group }),
  );
  return event;
};
