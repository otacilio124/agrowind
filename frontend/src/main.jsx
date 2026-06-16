import "maplibre-gl/dist/maplibre-gl.css";
import "./styles/index.css";

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";

import App from "./App.jsx";
import ConnectionGate from "./components/ConnectionGate.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ConnectionGate>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ConnectionGate>
  </React.StrictMode>
);
