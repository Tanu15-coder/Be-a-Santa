import { defineAuth } from "@aws-amplify/backend";
import { postConfirmation } from "./post-confirmation/resource";

// Sign-up picks Donor or NGO in custom:role; the post-confirmation trigger adds the user to that group.
// Admins are added to the Admin group by hand in the Cognito console.
export const auth = defineAuth({
  loginWith: { email: true },
  userAttributes: {
    "custom:role": { dataType: "String", mutable: false },
  },
  // Order sets precedence: an admin who also signed up as a donor keeps Admin access.
  groups: ["Admin", "NGO", "Donor"],
  triggers: { postConfirmation },
  access: (allow) => [allow.resource(postConfirmation).to(["addUserToGroup"])],
});
