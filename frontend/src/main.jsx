import React from "react";
import { createRoot } from "react-dom/client";
import IdleSession from "./components/common/IdleSession";
import AppRouter from "./routes/AppRouter";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <CartProvider>
        <AppRouter />
        <IdleSession />
      </CartProvider>
    </AuthProvider>
  </React.StrictMode>,
);
