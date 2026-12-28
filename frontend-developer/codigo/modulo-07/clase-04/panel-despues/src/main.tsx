import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { Anunciador } from "./components/Anunciador";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Anunciador>
      <App />
    </Anunciador>
  </StrictMode>,
);
