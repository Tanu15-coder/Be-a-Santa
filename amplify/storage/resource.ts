import { defineStorage } from "@aws-amplify/backend";

// One bucket, one folder per purpose. Size and type limits are checked in the browser
// (src/lib/rules.ts) before upload.
export const storage = defineStorage({
  name: "beASantaFiles",
  access: (allow) => ({
    // Registration documents: only the NGO that uploaded them, and admins.
    "ngo-docs/{entity_id}/*": [
      allow.entity("identity").to(["read", "write", "delete"]),
      allow.groups(["Admin"]).to(["read"]),
    ],
    // Wish photos and videos, bills and delivery proof are public.
    "wish-media/*": [allow.guest.to(["read"]), allow.authenticated.to(["read"]), allow.groups(["NGO"]).to(["read", "write"])],
    "bills/*": [allow.guest.to(["read"]), allow.authenticated.to(["read"]), allow.groups(["NGO"]).to(["read", "write"])],
    "proof/*": [allow.guest.to(["read"]), allow.authenticated.to(["read"]), allow.groups(["NGO"]).to(["read", "write"])],
    "ngo-media/*": [allow.guest.to(["read"]), allow.authenticated.to(["read"]), allow.groups(["NGO"]).to(["read", "write"])],
  }),
});
