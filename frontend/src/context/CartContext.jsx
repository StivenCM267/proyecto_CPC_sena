import { createContext, useContext, useEffect, useState } from "react";
const Context = createContext(null);
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const data = JSON.parse(localStorage.getItem("cpc-react-cart") || "[]");
      return Array.isArray(data)
        ? data.filter(
            (i) =>
              Number.isInteger(i.id) &&
              Number.isInteger(i.quantity) &&
              i.quantity > 0,
          )
        : [];
    } catch {
      return [];
    }
  });
  const [date, setDate] = useState(
    () => localStorage.getItem("cpc-react-cart-date") || "",
  );
  useEffect(() => {
    localStorage.setItem("cpc-react-cart-date", date);
  }, [date]);
  useEffect(() => {
    const sync = (e) => {
      if (e.key === "cpc-react-cart") {
        try {
          const value = JSON.parse(e.newValue || "[]");
          if (Array.isArray(value))
            setItems(
              value.filter(
                (i) =>
                  Number.isSafeInteger(i.id) &&
                  Number.isInteger(i.quantity) &&
                  i.quantity > 0 &&
                  i.quantity <= 999,
              ),
            );
        } catch {
          // JSON dañado en otra pestaña: se ignora y se conserva el carrito actual.
        }
      } else if (e.key === "cpc-react-cart-date") setDate(e.newValue || "");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    localStorage.setItem("cpc-react-cart", JSON.stringify(items));
  }, [items]);
  function add(id, quantity = 1, note = "") {
    setItems((old) => {
      const existing = old.find((i) => i.id === id);
      return existing
        ? old.map((i) =>
            i.id === id
              ? {
                  ...i,
                  note: note || i.note || "",
                  quantity: Math.min(999, i.quantity + quantity),
                }
              : i,
          )
        : [...old, { id, quantity, note }];
    });
  }
  function update(id, quantity) {
    setItems((old) =>
      quantity > 0
        ? old.map((i) =>
            i.id === id
              ? { ...i, quantity: Math.min(999, Math.floor(quantity)) }
              : i,
          )
        : old.filter((i) => i.id !== id),
    );
  }
  return (
    <Context.Provider
      value={{ items, add, update, clear: () => setItems([]), date, setDate }}
    >
      {children}
    </Context.Provider>
  );
}
export const useCart = () => useContext(Context);
