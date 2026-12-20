import { Amplify } from "aws-amplify";

// `npx ampx sandbox` and the Amplify build write amplify_outputs.json. A glob lets the site still build without it.
const outputs = import.meta.glob<Parameters<typeof Amplify.configure>[0]>("../../amplify_outputs.json", {
  eager: true,
  import: "default",
})["../../amplify_outputs.json"];

if (outputs) Amplify.configure(outputs);

/** False until a backend is deployed. The NGO and admin pages run on sample data until then. */
export const amplifyReady = Boolean(outputs);
