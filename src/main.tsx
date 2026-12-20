import "@fontsource/cherry-bomb-one/latin-400.css";
import "@fontsource/cherry-bomb-one/latin-ext-400.css";
import "@fontsource/mountains-of-christmas/latin-700.css";
import "@fontsource/mali/500.css";
import "@fontsource/mali/600.css";
import "@fontsource/mali/700.css";
import "./index.css";
import "./components/winter/winter.css";
import "./components/console.css";
import "./lib/amplify";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
