import { defineStorage } from "@aws-amplify/backend";

// One bucket, one folder per purpose. Size and type limits are checked in the browser
// (src/lib/rules.ts) before upload.
//
// A signed-in user in a Cognito group gets only that group's role, so rules are written per group:
// allow.authenticated and allow.entity("identity") would not reach Donor, NGO or Admin users.
const publicMedia = (allow: Parameters<NonNullable<Parameters<typeof defineStorage>[0]["access"]>>[0]) => [
  allow.guest.to(["read"]),
  allow.groups(["NGO"]).to(["read", "write"]),
  allow.groups(["Donor", "Admin"]).to(["read"]),
];

export const storage = defineStorage({
  name: "beASantaFiles",
  access: (allow) => ({
    // Registration documents: NGOs upload, only admins read. (A group rule can't be limited to
    // the uploader's own folder, so NGOs can't read them back.)
    "ngo-docs/*": [allow.groups(["NGO"]).to(["write"]), allow.groups(["Admin"]).to(["read"])],
    // Wish photos and videos, bills, NGO intro media and delivery proof are public.
    "wish-media/*": publicMedia(allow),
    "bills/*": publicMedia(allow),
    "proof/*": publicMedia(allow),
    "ngo-media/*": publicMedia(allow),
  }),
});
