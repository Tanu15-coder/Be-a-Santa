import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/700.css";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/600.css";
import "./index.css";
import { Amplify } from "aws-amplify";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";

// `npx ampx sandbox` writes amplify_outputs.json. A glob lets the site still build without it.
const outputs = import.meta.glob<Parameters<typeof Amplify.configure>[0]>("../amplify_outputs.json", {
  eager: true,
  import: "default",
})["../amplify_outputs.json"];
if (outputs) Amplify.configure(outputs);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
