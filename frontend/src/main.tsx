import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* useTransitions={false}: this app has no Suspense/loader-based data
        routes, so there's no benefit to deferring navigation as a low
        priority React transition — it only adds an unpredictable gap
        between calling navigate() and the new route actually committing. */}
    <BrowserRouter useTransitions={false}>
      <App />
    </BrowserRouter>
  </StrictMode>
);
